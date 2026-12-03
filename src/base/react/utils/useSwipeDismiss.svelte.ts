// Ported from mui/base-ui packages/react/src/utils/useSwipeDismiss.ts @ v1.9.0
// Svelte: options come through a getter that is read untracked whenever the hook needs them, so the
// callbacks always see the caller's current values. `swiping`, `swipeDirection` and `dragDismissed`
// are getter-backed `$state`. Handlers take native DOM events: React's `event.nativeEvent` is the
// event itself here, except for the touch-move wrapper `moveNative` builds.
import { untrack } from 'svelte';
import type * as React from '../../shims/react.js';
import { clamp } from '../../utils/clamp.js';
import { ownerDocument } from '../../utils/owner.js';
import { closest, contains, getTarget } from '../floating-ui-react/utils/element.js';
import { findScrollableAncestor, findScrollableTouchTarget } from './scrollable.js';
import type { ScrollAxis } from './scrollable.js';
import { getElementAtPoint } from './getElementAtPoint.js';
import { getElementTransform } from './getElementTransform.js';

export type SwipeDirection = 'up' | 'down' | 'left' | 'right';

interface SwipeDismissNativeTouchMove {
	readonly touches: TouchList;
	readonly currentTarget: HTMLElement;
	readonly nativeEvent: TouchEvent;
	readonly defaultPrevented: boolean;
	readonly timeStamp: number;
}

type SwipeDismissNativeEvent = PointerEvent | TouchEvent;
type SwipeDismissStartEvent = PointerEvent | TouchEvent;
type SwipeDismissMoveEvent = PointerEvent | TouchEvent | SwipeDismissNativeTouchMove;
type SwipeDismissEndEvent = PointerEvent | TouchEvent;
type SwipeProgressDetailsInternal = {
	deltaX: number;
	deltaY: number;
	direction: SwipeDirection | undefined;
};

const DEFAULT_SWIPE_THRESHOLD = 40;
const REVERSE_CANCEL_THRESHOLD = 10;
const MIN_VELOCITY_DURATION_MS = 50;
// Under one frame at 240 Hz, so it only damps near-simultaneous samples.
const MIN_RELEASE_VELOCITY_DURATION_MS = 4;
const MAX_RELEASE_VELOCITY_AGE_MS = 80;
const MIN_VELOCITY_SAMPLE_DISTANCE = 1;
const DEFAULT_IGNORE_SELECTOR = 'button,a,input,select,textarea,label,[role="button"]';

export function getDisplacement(direction: SwipeDirection, deltaX: number, deltaY: number) {
	switch (direction) {
		case 'up':
			return -deltaY;
		case 'down':
			return deltaY;
		case 'left':
			return -deltaX;
		case 'right':
			return deltaX;
		default:
			return 0;
	}
}

function getValidTimeStamp(timeStamp: number): number | null {
	return Number.isFinite(timeStamp) && timeStamp > 0 ? timeStamp : null;
}

function getDragTransform(dragOffset: { x: number; y: number }, scale: number): string {
	return `translate3d(${dragOffset.x}px,${dragOffset.y}px,0) scale(${scale})`;
}

function hasPrimaryMouseButton(buttons: number): boolean {
	return buttons % 2 === 1;
}

/** React's `event.nativeEvent`: the wrapped event for `moveNative`, otherwise the event itself. */
function getNativeEvent(event: SwipeDismissMoveEvent): SwipeDismissNativeEvent {
	return 'nativeEvent' in event ? event.nativeEvent : event;
}

function isTouchEvent(
	event: SwipeDismissMoveEvent,
): event is TouchEvent | SwipeDismissNativeTouchMove {
	return 'touches' in event;
}

function safelyChangePointerCapture(
	element: HTMLElement,
	pointerId: number,
	method: 'setPointerCapture' | 'releasePointerCapture',
) {
	const pointerCaptureMethod = element[method];
	if (typeof pointerCaptureMethod !== 'function') {
		return;
	}

	try {
		pointerCaptureMethod.call(element, pointerId);
	} catch (error) {
		if (error && typeof error === 'object' && 'name' in error && error.name === 'NotFoundError') {
			return;
		}
		throw error;
	}
}

export function useSwipeDismiss(
	getOptions: () => UseSwipeDismissOptions,
): UseSwipeDismissReturnValue {
	const options = () => untrack(getOptions);

	function getConfig() {
		const { directions, swipeThreshold: swipeThresholdProp } = options();
		const allowLeft = directions.includes('left');
		const allowRight = directions.includes('right');
		const allowUp = directions.includes('up');
		const allowDown = directions.includes('down');
		const hasHorizontal = allowLeft || allowRight;
		const hasVertical = allowUp || allowDown;
		return {
			directions,
			primaryDirection: directions.length === 1 ? directions[0] : undefined,
			swipeThresholdDefault: Math.max(
				0,
				typeof swipeThresholdProp === 'number' ? swipeThresholdProp : DEFAULT_SWIPE_THRESHOLD,
			),
			allowLeft,
			allowRight,
			allowUp,
			allowDown,
			hasHorizontal,
			hasVertical,
			// Consumers only pass directions on a single axis.
			scrollAxis: (hasHorizontal ? 'horizontal' : 'vertical') as ScrollAxis,
		};
	}

	const ignoreSelector = DEFAULT_IGNORE_SELECTOR;

	let currentSwipeDirection = $state.raw<SwipeDirection | undefined>(undefined);
	let isSwiping = $state.raw(false);
	let dragDismissed = $state.raw(false);

	let dragStartPos = { x: 0, y: 0 };
	let dragOffset = { x: 0, y: 0 };
	let lastMovePos: { x: number; y: number } | null = null;
	let initialTransform = { x: 0, y: 0, scale: 1 };
	let intendedSwipeDirection: SwipeDirection | undefined;
	let maxSwipeDisplacement = 0;
	let cancelledSwipe = false;
	let swipeCancelBaseline = { x: 0, y: 0 };
	let isFirstPointerMove = false;
	let pendingSwipe = false;
	let pendingSwipeStartPos: { x: number; y: number } | null = null;
	let swipeFromScrollable = false;
	let sawPrimaryButtonsOnMove = false;
	let elementSize = { width: 0, height: 0 };
	let swipeProgress = 0;
	let swipeThreshold = untrack(() => getConfig().swipeThresholdDefault);
	let swipeThresholdFunction:
		| ((details: { element: HTMLElement; direction: SwipeDirection }) => number)
		| null = null;
	let swipeStartTime: number | null = null;
	let lastDragSample: { x: number; y: number; time: number } | null = null;
	let hasStationarySample = false;
	let lastDragVelocity = { x: 0, y: 0 };
	let lastProgressDetails: SwipeProgressDetailsInternal | null = null;
	let isSwipingRef = false;
	let dragStyleSnapshot: [string, string] | null = null;

	function setSwiping(nextSwiping: boolean) {
		if (isSwipingRef === nextSwiping) {
			return;
		}

		isSwipingRef = nextSwiping;
		isSwiping = nextSwiping;
		options().onSwipingChange?.(nextSwiping);
	}

	function resolveSwipeThreshold(direction: SwipeDirection | undefined) {
		if (!direction) {
			return;
		}

		const element = options().elementRef.current;
		const thresholdFunction = swipeThresholdFunction;
		if (!element || !thresholdFunction) {
			return;
		}

		const value = thresholdFunction({ element, direction });

		swipeThreshold = Math.max(0, value);
	}

	function updateSwipeProgress(progress: number, details?: SwipeProgressDetailsInternal) {
		const nextProgress = Number.isFinite(progress) ? clamp(progress, 0, 1) : 0;
		const progressChanged = nextProgress !== swipeProgress;
		let detailsChanged = false;

		if (details) {
			const lastDetails = lastProgressDetails;

			detailsChanged =
				!lastDetails ||
				lastDetails.deltaX !== details.deltaX ||
				lastDetails.deltaY !== details.deltaY ||
				lastDetails.direction !== details.direction;
		}

		if (!progressChanged && !detailsChanged) {
			return;
		}

		swipeProgress = nextProgress;
		if (details) {
			lastProgressDetails = details;
		} else if (progressChanged) {
			lastProgressDetails = null;
		}
		options().onProgress?.(nextProgress, details);
	}

	function syncDragStyles(swiping: boolean) {
		const { elementRef, trackDrag = true, movementCssVars } = options();
		const element = elementRef.current;
		if (!trackDrag || !element) {
			if (!swiping) {
				dragStyleSnapshot = null;
			}
			return;
		}

		const style = element.style;
		if (swiping) {
			if (!dragStyleSnapshot) {
				dragStyleSnapshot = [style.transition, style.transform];
			}

			style.transition = 'none';
		} else if (dragStyleSnapshot) {
			[style.transition, style.transform] = dragStyleSnapshot;
			dragStyleSnapshot = null;
		}

		const deltaX = dragOffset.x - initialTransform.x;
		const deltaY = dragOffset.y - initialTransform.y;

		if (swiping) {
			style.transform = getDragTransform(dragOffset, initialTransform.scale);
		}

		style.setProperty(movementCssVars.x, `${deltaX}px`);
		style.setProperty(movementCssVars.y, `${deltaY}px`);
	}

	function recordDragSample(offset: { x: number; y: number }, timeStamp: number | null) {
		if (timeStamp === null) {
			return;
		}

		const lastSample = lastDragSample;
		if (lastSample && timeStamp > lastSample.time) {
			// Some Android devices emit one effectively stationary move immediately before release.
			// Keep the last moving sample and its timestamp. Repeated stationary moves still clear
			// the velocity, and a release after a hold still expires the last moving sample.
			const stationary =
				Math.abs(offset.x - lastSample.x) < MIN_VELOCITY_SAMPLE_DISTANCE &&
				Math.abs(offset.y - lastSample.y) < MIN_VELOCITY_SAMPLE_DISTANCE;
			const skipSample = stationary && !hasStationarySample;
			hasStationarySample = stationary;
			if (skipSample) {
				return;
			}

			const durationMs = Math.max(timeStamp - lastSample.time, MIN_RELEASE_VELOCITY_DURATION_MS);
			lastDragVelocity = {
				x: (offset.x - lastSample.x) / durationMs,
				y: (offset.y - lastSample.y) / durationMs,
			};
		}

		lastDragSample = { x: offset.x, y: offset.y, time: timeStamp };
	}

	function reset() {
		currentSwipeDirection = undefined;
		setSwiping(false);
		dragDismissed = false;
		updateSwipeProgress(0);

		swipeThreshold = getConfig().swipeThresholdDefault;
		swipeThresholdFunction = null;
		dragStartPos = { x: 0, y: 0 };
		dragOffset = { x: 0, y: 0 };
		initialTransform = { x: 0, y: 0, scale: 1 };
		intendedSwipeDirection = undefined;
		maxSwipeDisplacement = 0;
		cancelledSwipe = false;
		swipeCancelBaseline = { x: 0, y: 0 };
		isFirstPointerMove = false;
		lastMovePos = null;
		pendingSwipe = false;
		pendingSwipeStartPos = null;
		swipeFromScrollable = false;
		sawPrimaryButtonsOnMove = false;
		elementSize = { width: 0, height: 0 };
		swipeStartTime = null;
		lastDragSample = null;
		hasStationarySample = false;
		lastDragVelocity = { x: 0, y: 0 };
		lastProgressDetails = null;
		syncDragStyles(false);
	}

	function getPrimaryPointerPosition(event: SwipeDismissMoveEvent) {
		if (isTouchEvent(event)) {
			const touch = event.touches[0];
			return touch ? { x: touch.clientX, y: touch.clientY } : null;
		}

		return { x: event.clientX, y: event.clientY };
	}

	function isTouchLikeEvent(event: SwipeDismissMoveEvent) {
		if (isTouchEvent(event)) {
			return true;
		}
		return event.pointerType === 'touch';
	}

	function getTargetAtPoint(position: { x: number; y: number }, nativeEvent: Event) {
		const root = options().elementRef.current?.getRootNode();
		const elementAtPoint = getElementAtPoint(root, position.x, position.y);
		const target = elementAtPoint ?? getTarget(nativeEvent);
		return target as HTMLElement | null;
	}

	function findGestureScrollableTouchTarget(
		target: EventTarget | null,
		root: HTMLElement,
	): HTMLElement | null {
		// The swiped element is positioned relative to the viewport, so the page scroller must not
		// gate the gesture (a reset like `html, body { height: 100%; overflow: auto }` makes `body`
		// a real scroll container). The drawer viewport's native touchmove handler already ignores it.
		const find = (axis: ScrollAxis) => {
			const scrollTarget = findScrollableTouchTarget(target, root, axis);
			const doc = ownerDocument(scrollTarget);
			return scrollTarget === doc.body || scrollTarget === doc.documentElement
				? null
				: scrollTarget;
		};

		return find(getConfig().scrollAxis);
	}

	function startSwipeAtPosition(
		event: SwipeDismissMoveEvent,
		position: { x: number; y: number },
		startOptions?: {
			ignoreScrollableTarget?: boolean | undefined;
			ignoreScrollableAncestors?: boolean | undefined;
		},
	) {
		const {
			elementRef,
			ignoreSelectorWhenTouch = true,
			ignoreScrollableAncestors = false,
			swipeThreshold: swipeThresholdProp,
			onSwipeStart,
		} = options();
		const { scrollAxis, swipeThresholdDefault, primaryDirection } = getConfig();
		const nativeEvent = getNativeEvent(event);

		swipeFromScrollable = false;
		const touchLike = isTouchLikeEvent(event);
		const target = getTargetAtPoint(position, nativeEvent);

		const doc = ownerDocument(elementRef.current);
		const body = doc.body;

		const scrollableTarget =
			touchLike && body ? findGestureScrollableTouchTarget(target, body) : null;
		const ignoreScrollableTarget = startOptions?.ignoreScrollableTarget ?? false;
		if (scrollableTarget && !ignoreScrollableTarget) {
			return false;
		}
		swipeFromScrollable = Boolean(scrollableTarget && ignoreScrollableTarget);

		const isInteractiveElement = closest(target, ignoreSelector);
		if (isInteractiveElement && (!touchLike || ignoreSelectorWhenTouch)) {
			return false;
		}

		const element = elementRef.current;
		if (ignoreScrollableAncestors && element && target) {
			const ignoreAncestors = startOptions?.ignoreScrollableAncestors ?? false;
			if (!ignoreAncestors && findScrollableAncestor(target, element, scrollAxis) != null) {
				return false;
			}
		}

		cancelledSwipe = false;
		intendedSwipeDirection = undefined;
		maxSwipeDisplacement = 0;

		dragStartPos = position;
		swipeStartTime = getValidTimeStamp(event.timeStamp);
		lastDragSample = null;
		hasStationarySample = false;
		lastDragVelocity = { x: 0, y: 0 };
		swipeCancelBaseline = position;
		lastMovePos = position;
		swipeThreshold = swipeThresholdDefault;
		swipeThresholdFunction = typeof swipeThresholdProp === 'function' ? swipeThresholdProp : null;

		if (element) {
			elementSize = { width: element.offsetWidth, height: element.offsetHeight };
			resolveSwipeThreshold(primaryDirection);
			const transform = getElementTransform(element);

			initialTransform = transform;
			dragOffset = { x: transform.x, y: transform.y };
			recordDragSample({ x: transform.x, y: transform.y }, swipeStartTime);

			if (!isTouchEvent(event)) {
				safelyChangePointerCapture(element, event.pointerId, 'setPointerCapture');
			}
		}

		onSwipeStart?.(nativeEvent);

		setSwiping(true);
		isFirstPointerMove = true;
		updateSwipeProgress(0);
		syncDragStyles(true);

		return true;
	}

	function resetPendingSwipeState() {
		clearPendingSwipeStartState();
		swipeFromScrollable = false;
		lastMovePos = null;
	}

	function clearPendingSwipeStartState() {
		pendingSwipe = false;
		pendingSwipeStartPos = null;
	}

	function cancelSwipeInteraction(event: PointerEvent) {
		resetPendingSwipeState();

		if (!isSwipingRef) {
			return;
		}

		setSwiping(false);

		const resolvedInitialTransform = initialTransform;

		dragOffset = { x: resolvedInitialTransform.x, y: resolvedInitialTransform.y };
		currentSwipeDirection = undefined;
		sawPrimaryButtonsOnMove = false;
		syncDragStyles(false);

		const element = options().elementRef.current;
		if (element) {
			safelyChangePointerCapture(element, event.pointerId, 'releasePointerCapture');
		}

		updateSwipeProgress(0, {
			deltaX: 0,
			deltaY: 0,
			direction: undefined,
		});

		options().onCancel?.(event);
	}

	function applyDirectionalDamping(deltaX: number, deltaY: number) {
		const { hasHorizontal, hasVertical, allowLeft, allowRight, allowUp, allowDown } = getConfig();
		const exponent = (value: number) => Math.sign(value) * Math.abs(value) ** 0.5;
		const dampAxis = (delta: number, allowNegative: boolean, allowPositive: boolean) => {
			if ((!allowNegative && delta < 0) || (!allowPositive && delta > 0)) {
				return exponent(delta);
			}
			return delta;
		};

		const newDeltaX = hasHorizontal ? dampAxis(deltaX, allowLeft, allowRight) : exponent(deltaX);
		const newDeltaY = hasVertical ? dampAxis(deltaY, allowUp, allowDown) : exponent(deltaY);

		return { x: newDeltaX, y: newDeltaY };
	}

	function canSwipeFromScrollEdgeOnPendingMove(
		scrollTarget: HTMLElement,
		deltaX: number,
		deltaY: number,
	): boolean | null {
		const { hasHorizontal, hasVertical, allowLeft, allowRight, allowUp, allowDown } = getConfig();
		// Swiping toward the axis start edge (down/right) is allowed when scrolled to the start;
		// toward the end edge (up/left) when scrolled to the end.
		const canSwipeOnAxis = (
			delta: number,
			scrollOffset: number,
			maxScrollOffset: number,
			allowTowardStart: boolean,
			allowTowardEnd: boolean,
		) =>
			(delta > 0 && scrollOffset <= 0 && allowTowardStart) ||
			(delta < 0 && scrollOffset >= Math.max(0, maxScrollOffset) && allowTowardEnd);

		if (hasVertical && deltaY !== 0) {
			return canSwipeOnAxis(
				deltaY,
				scrollTarget.scrollTop,
				scrollTarget.scrollHeight - scrollTarget.clientHeight,
				allowDown,
				allowUp,
			);
		}

		if (hasHorizontal && deltaX !== 0) {
			return canSwipeOnAxis(
				deltaX,
				scrollTarget.scrollLeft,
				scrollTarget.scrollWidth - scrollTarget.clientWidth,
				allowRight,
				allowLeft,
			);
		}

		return null;
	}

	function handleStart(event: SwipeDismissStartEvent) {
		const { enabled, canStart } = options();
		if (!enabled) {
			return;
		}

		if (event.defaultPrevented) {
			return;
		}

		if (!isTouchEvent(event) && event.button !== 0) {
			return;
		}

		const startPos = getPrimaryPointerPosition(event);
		if (!startPos) {
			return;
		}

		pendingSwipe = true;
		pendingSwipeStartPos = startPos;
		swipeFromScrollable = false;
		sawPrimaryButtonsOnMove = !isTouchEvent(event);

		const allowedToStart = canStart
			? canStart(startPos, {
					nativeEvent: event,
					direction: getConfig().primaryDirection,
				})
			: true;
		if (!allowedToStart) {
			return;
		}

		if (startSwipeAtPosition(event, startPos)) {
			clearPendingSwipeStartState();
		}
	}

	function handleMoveCore(
		event: SwipeDismissMoveEvent,
		position: { x: number; y: number },
		movement: { x: number; y: number },
	) {
		const { enabled, trackDrag = true } = options();
		const {
			allowLeft,
			allowRight,
			allowUp,
			allowDown,
			hasHorizontal,
			hasVertical,
			primaryDirection,
		} = getConfig();
		if (!enabled || !isSwipingRef) {
			return;
		}

		const target = getTarget(getNativeEvent(event)) as HTMLElement | null;
		if (isTouchLikeEvent(event) && !swipeFromScrollable) {
			const boundaryElement = event.currentTarget as HTMLElement;
			if (findGestureScrollableTouchTarget(target, boundaryElement)) {
				return;
			}
		}

		if (!isTouchEvent(event)) {
			// Prevent text selection on Safari
			event.preventDefault();
		}

		if (isFirstPointerMove) {
			isFirstPointerMove = false;
			// Reset the drag origin to the first move's position to absorb the gap between the press and
			// the first move event — notably on iOS touch, where the first `touchmove` arrives already
			// offset from the `touchstart` — which would otherwise make the dragged element jump. This
			// only matters when an element follows the pointer; when `trackDrag` is false (e.g. the
			// swipe-area, which only opens the drawer) keep the original press position so a quick flick
			// still registers: on a low-refresh-rate display the whole travel can land in this single
			// first move, and discarding it would drop the gesture.
			if (trackDrag) {
				dragStartPos = position;
				const moveTime = getValidTimeStamp(event.timeStamp);
				if (moveTime !== null) {
					swipeStartTime = moveTime;
				}
				lastDragSample = null;
				hasStationarySample = false;
			}
		}

		const clientX = position.x;
		const clientY = position.y;
		const movementX = movement.x;
		const movementY = movement.y;

		if (
			(movementY < 0 && clientY > swipeCancelBaseline.y) ||
			(movementY > 0 && clientY < swipeCancelBaseline.y)
		) {
			swipeCancelBaseline = { x: swipeCancelBaseline.x, y: clientY };
		}

		if (
			(movementX < 0 && clientX > swipeCancelBaseline.x) ||
			(movementX > 0 && clientX < swipeCancelBaseline.x)
		) {
			swipeCancelBaseline = { x: clientX, y: swipeCancelBaseline.y };
		}

		const deltaX = clientX - dragStartPos.x;
		const deltaY = clientY - dragStartPos.y;
		const cancelDeltaY = clientY - swipeCancelBaseline.y;
		const cancelDeltaX = clientX - swipeCancelBaseline.x;

		let candidate: SwipeDirection | undefined;
		if (!intendedSwipeDirection) {
			if (Math.abs(deltaX) >= Math.abs(deltaY)) {
				candidate = deltaX > 0 ? 'right' : 'left';
			} else {
				candidate = deltaY > 0 ? 'down' : 'up';
			}

			if (candidate) {
				const isAllowed =
					(candidate === 'left' && allowLeft) ||
					(candidate === 'right' && allowRight) ||
					(candidate === 'up' && allowUp) ||
					(candidate === 'down' && allowDown);
				if (isAllowed) {
					intendedSwipeDirection = candidate;
					maxSwipeDisplacement = getDisplacement(candidate, deltaX, deltaY);
					currentSwipeDirection = candidate;
					resolveSwipeThreshold(candidate);
				}
			}
		} else {
			const direction = intendedSwipeDirection;
			const currentDisplacement = getDisplacement(direction, cancelDeltaX, cancelDeltaY);
			if (currentDisplacement > swipeThreshold) {
				cancelledSwipe = false;
				currentSwipeDirection = direction;
			} else if (
				!(allowLeft && allowRight) &&
				!(allowUp && allowDown) &&
				maxSwipeDisplacement - currentDisplacement >= REVERSE_CANCEL_THRESHOLD
			) {
				// Mark that a change-of-mind has occurred
				cancelledSwipe = true;
			}
		}

		const dampedDelta = applyDirectionalDamping(deltaX, deltaY);
		let newOffsetX = initialTransform.x;
		let newOffsetY = initialTransform.y;

		if (hasHorizontal) {
			newOffsetX += dampedDelta.x;
		}
		if (hasVertical) {
			newOffsetY += dampedDelta.y;
		}

		// Only rewrite drag styles when the drag offset actually changed. `syncDragStyles` writes the
		// raw (undamped) frozen transform and movement vars, relying on the consumer's `onProgress`
		// to overwrite them with damped styles — but `updateSwipeProgress` dedupes unchanged
		// deltas and skips `onProgress`. A move that doesn't change the offset (e.g. the cursor
		// pinned at a screen edge during an off-screen drag, jittering only on the ignored axis)
		// would otherwise reinstate the raw styles with no correction, jumping the element to the
		// undamped position.
		const previousOffset = dragOffset;
		const offsetChanged = newOffsetX !== previousOffset.x || newOffsetY !== previousOffset.y;

		dragOffset = { x: newOffsetX, y: newOffsetY };
		if (offsetChanged) {
			syncDragStyles(true);
		}
		recordDragSample({ x: newOffsetX, y: newOffsetY }, getValidTimeStamp(event.timeStamp));
		const dragDeltaX = newOffsetX - initialTransform.x;
		const dragDeltaY = newOffsetY - initialTransform.y;
		const progressDetails: SwipeProgressDetailsInternal = {
			deltaX: dragDeltaX,
			deltaY: dragDeltaY,
			direction: intendedSwipeDirection,
		};

		let progress = 0;
		const progressDirection = primaryDirection ?? intendedSwipeDirection;
		if (progressDirection) {
			const size =
				progressDirection === 'left' || progressDirection === 'right'
					? elementSize.width
					: elementSize.height;
			const scale = initialTransform.scale || 1;
			const progressDisplacement = getDisplacement(progressDirection, dragDeltaX, dragDeltaY);
			if (size > 0 && scale > 0 && progressDisplacement > 0) {
				progress = progressDisplacement / (size * scale);
			}
		}

		updateSwipeProgress(progress, progressDetails);
	}

	function handleEnd(event: SwipeDismissEndEvent) {
		const { enabled, elementRef, onRelease, onDismiss } = options();
		const { directions, primaryDirection } = getConfig();
		if (!enabled) {
			return;
		}

		const resolvedDragOffset = dragOffset;
		const resolvedInitialTransform = initialTransform;
		const releaseDeltaX = resolvedDragOffset.x - resolvedInitialTransform.x;
		const releaseDeltaY = resolvedDragOffset.y - resolvedInitialTransform.y;
		const progressDetails: SwipeProgressDetailsInternal = {
			deltaX: releaseDeltaX,
			deltaY: releaseDeltaY,
			direction: intendedSwipeDirection,
		};

		if (!isSwipingRef) {
			resetPendingSwipeState();
			updateSwipeProgress(0, progressDetails);
			return;
		}

		setSwiping(false);
		resetPendingSwipeState();
		sawPrimaryButtonsOnMove = false;

		const element = elementRef.current;
		if (element) {
			if (!isTouchEvent(event)) {
				safelyChangePointerCapture(element, event.pointerId, 'releasePointerCapture');
			}
		}

		const deltaX = releaseDeltaX;
		const deltaY = releaseDeltaY;
		const startTime = swipeStartTime;
		const endTime = getValidTimeStamp(event.timeStamp);
		const durationMs =
			startTime !== null && endTime !== null && endTime > startTime ? endTime - startTime : 0;
		const velocityDurationMs = durationMs > 0 ? Math.max(durationMs, MIN_VELOCITY_DURATION_MS) : 0;
		const velocityX = velocityDurationMs > 0 ? deltaX / velocityDurationMs : 0;
		const velocityY = velocityDurationMs > 0 ? deltaY / velocityDurationMs : 0;
		let releaseVelocityX = lastDragVelocity.x;
		let releaseVelocityY = lastDragVelocity.y;
		const lastSample = lastDragSample;
		if (lastSample && endTime !== null && endTime >= lastSample.time) {
			const ageMs = endTime - lastSample.time;
			if (ageMs <= MAX_RELEASE_VELOCITY_AGE_MS) {
				const sampleDurationMs = Math.max(ageMs, MIN_RELEASE_VELOCITY_DURATION_MS);
				const deltaFromLastSampleX = resolvedDragOffset.x - lastSample.x;
				const deltaFromLastSampleY = resolvedDragOffset.y - lastSample.y;
				const sampleVelocityX = deltaFromLastSampleX / sampleDurationMs;
				const sampleVelocityY = deltaFromLastSampleY / sampleDurationMs;
				if (Math.abs(deltaFromLastSampleX) >= MIN_VELOCITY_SAMPLE_DISTANCE) {
					releaseVelocityX = sampleVelocityX;
				}
				if (Math.abs(deltaFromLastSampleY) >= MIN_VELOCITY_SAMPLE_DISTANCE) {
					releaseVelocityY = sampleVelocityY;
				}
			} else {
				releaseVelocityX = 0;
				releaseVelocityY = 0;
			}
		}

		const releaseDecision = onRelease?.({
			event,
			direction: intendedSwipeDirection,
			deltaX,
			deltaY,
			velocityX,
			velocityY,
			releaseVelocityX,
			releaseVelocityY,
		});
		const hasReleaseDecision = typeof releaseDecision === 'boolean';

		if (cancelledSwipe && !hasReleaseDecision) {
			dragOffset = { x: resolvedInitialTransform.x, y: resolvedInitialTransform.y };
			currentSwipeDirection = undefined;
			syncDragStyles(false);
			updateSwipeProgress(0, progressDetails);
			return;
		}

		let shouldClose = false;
		let dismissDirection: SwipeDirection | undefined;

		if (hasReleaseDecision) {
			shouldClose = releaseDecision;
			dismissDirection = intendedSwipeDirection ?? primaryDirection;
		} else {
			for (const direction of directions) {
				if (getDisplacement(direction, deltaX, deltaY) > swipeThreshold) {
					shouldClose = true;
					dismissDirection = direction;
					break;
				}
			}
		}

		if (shouldClose && dismissDirection) {
			currentSwipeDirection = dismissDirection;
			dragDismissed = true;
			syncDragStyles(false);
			onDismiss?.(event, { direction: dismissDirection });
		} else {
			dragOffset = { x: resolvedInitialTransform.x, y: resolvedInitialTransform.y };
			currentSwipeDirection = undefined;
			syncDragStyles(false);
			updateSwipeProgress(0, progressDetails);
		}
	}

	function handleMove(event: SwipeDismissMoveEvent) {
		const { canStart, elementRef } = options();
		const { primaryDirection } = getConfig();
		const currentPos = getPrimaryPointerPosition(event);
		if (!currentPos) {
			return;
		}

		let endAfterMove = false;

		if (!isTouchEvent(event)) {
			const hasPrimaryButton = hasPrimaryMouseButton(event.buttons);
			if (hasPrimaryButton) {
				sawPrimaryButtonsOnMove = true;
			}

			// Cancel the swipe if a non-primary button takes over the interaction.
			// This handles cases where a right-click interrupts dragging.
			if (event.buttons !== 0 && !hasPrimaryButton) {
				cancelSwipeInteraction(event);
				return;
			}

			// A `buttons: 0` pointermove means the primary button was already released, so the gesture is
			// over even if no pointerup reached us. On fast trackpad flicks this trailing move is
			// dispatched just before pointerup; treat it as the release (mirroring touchend) instead of
			// cancelling and snapping the element back.
			if (event.buttons === 0 && sawPrimaryButtonsOnMove) {
				if (!isSwipingRef) {
					// The gesture never activated — discard it.
					handleEnd(event);
					return;
				}
				// This release move can itself carry the threshold-crossing displacement (and the peak
				// release velocity), so let it flow through `handleMoveCore` below to update the drag
				// offset / velocity sample, then commit the release afterwards.
				endAfterMove = true;
			}
		}

		// Svelte: React reads the `isSwiping` state of the last render here; the ref holds the same
		// value once React has committed, and is current within a single event dispatch.
		if (!isSwipingRef && pendingSwipe) {
			const nativeEvent = getNativeEvent(event);
			if (!isTouchLikeEvent(event) && (event.defaultPrevented || nativeEvent.defaultPrevented)) {
				resetPendingSwipeState();
				return;
			}

			const allowedToStart = canStart
				? canStart(currentPos, {
						nativeEvent,
						direction: primaryDirection,
					})
				: true;

			if (allowedToStart) {
				const pendingStartPos = pendingSwipeStartPos;
				let ignoreScrollableOnStart = false;
				if (isTouchLikeEvent(event)) {
					const element = elementRef.current;
					if (pendingStartPos && element) {
						const target = getTargetAtPoint(currentPos, nativeEvent);
						const doc = ownerDocument(element);
						const body = doc.body;
						const scrollTarget = body ? findGestureScrollableTouchTarget(target, body) : null;

						if (
							scrollTarget &&
							(contains(element, scrollTarget) || contains(scrollTarget, element))
						) {
							const deltaX = currentPos.x - pendingStartPos.x;
							const deltaY = currentPos.y - pendingStartPos.y;
							const canSwipeFromEdge = canSwipeFromScrollEdgeOnPendingMove(
								scrollTarget,
								deltaX,
								deltaY,
							);

							if (canSwipeFromEdge === false) {
								return;
							}

							if (canSwipeFromEdge === true) {
								ignoreScrollableOnStart = true;
							}
						}
					}
				}

				const started = startSwipeAtPosition(event, currentPos, {
					ignoreScrollableTarget: ignoreScrollableOnStart,
					ignoreScrollableAncestors: ignoreScrollableOnStart,
				});
				if (started) {
					if (pendingStartPos && ignoreScrollableOnStart) {
						// Preserve displacement between touchstart and the move that activates swipe from
						// a scroll-edge so quick flicks can dismiss.
						clearPendingSwipeStartState();
						dragStartPos = pendingStartPos;
						swipeCancelBaseline = pendingStartPos;
						lastMovePos = pendingStartPos;
						isFirstPointerMove = false;
					} else {
						// Start from the current in-bounds position without dropping follow-up move
						// displacement; this avoids jumps when entering from outside the element while
						// keeping swipe tracking responsive on the next move.
						clearPendingSwipeStartState();
						swipeFromScrollable = false;
					}
				}
			}
		}

		const previousPos = lastMovePos;
		const movement =
			previousPos === null
				? { x: 0, y: 0 }
				: { x: currentPos.x - previousPos.x, y: currentPos.y - previousPos.y };

		lastMovePos = currentPos;
		handleMoveCore(event, currentPos, movement);

		// `endAfterMove` is only set in the non-touch branch above; the `'touches'` guard re-narrows the
		// event type for `handleEnd` after the shared move handling has run.
		if (endAfterMove && !isTouchEvent(event)) {
			handleEnd(event);
		}
	}

	// Feeds a native touchmove into the swipe pipeline. Used by consumers that claim the gesture
	// in a capture-phase listener and stop it from reaching the element's own touch handlers.
	function moveNative(nativeEvent: TouchEvent, currentTarget: HTMLElement) {
		handleMove({
			touches: nativeEvent.touches,
			currentTarget,
			nativeEvent,
			defaultPrevented: nativeEvent.defaultPrevented,
			timeStamp: nativeEvent.timeStamp,
		});
	}

	function getDragStyles(): React.CSSProperties {
		// Svelte: reading the state the React hook re-renders on makes a caller's `$derived` recompute
		// whenever React would re-render it.
		void isSwiping;
		void currentSwipeDirection;
		const { movementCssVars } = options();
		// Read `isSwipingRef`, not the lagging `isSwiping` state, to match the imperative writer
		// `syncDragStyles`. Otherwise a render that commits before `setSwiping(true)` flushes strips the
		// transform it just wrote, flashing the popup to its resting position for a frame.
		const swiping = isSwipingRef;
		const deltaX = dragOffset.x - initialTransform.x;
		const deltaY = dragOffset.y - initialTransform.y;

		if (!swiping && deltaX === 0 && deltaY === 0 && !dragDismissed) {
			return {
				[movementCssVars.x]: '0px',
				[movementCssVars.y]: '0px',
			};
		}

		return {
			transition: swiping ? 'none' : undefined,
			// While swiping, freeze the element at its current visual transform so it doesn't snap to the
			// end position.
			transform: swiping ? getDragTransform(dragOffset, initialTransform.scale) : undefined,
			[movementCssVars.x]: `${deltaX}px`,
			[movementCssVars.y]: `${deltaY}px`,
		};
	}

	function getPointerProps() {
		if (!getOptions().enabled) {
			return {};
		}

		return {
			onpointerdown: handleStart,
			onpointermove: handleMove,
			onpointerup: handleEnd,
			onpointercancel: handleEnd,
		} as const;
	}

	function getTouchProps() {
		if (!getOptions().enabled) {
			return {};
		}

		return {
			ontouchstart: handleStart,
			ontouchmove: handleMove,
			ontouchend: handleEnd,
			ontouchcancel: handleEnd,
		} as const;
	}

	return {
		get swiping() {
			return isSwiping;
		},
		get swipeDirection() {
			return currentSwipeDirection;
		},
		get dragDismissed() {
			return dragDismissed;
		},
		getPointerProps,
		getTouchProps,
		moveNative,
		getDragStyles,
		reset,
	};
}

export interface UseSwipeDismissState {}

export interface UseSwipeDismissDetails {
	nativeEvent: PointerEvent | TouchEvent;
	direction: SwipeDirection | undefined;
}

export type UseSwipeDismissProgressDetails = SwipeProgressDetailsInternal;

export interface UseSwipeDismissOptions {
	enabled: boolean;
	directions: SwipeDirection[];
	elementRef: React.RefObject<HTMLElement | null>;
	movementCssVars: { x: string; y: string };
	/**
	 * The minimum distance (in pixels) the pointer must travel from the initial swipe point
	 * before the gesture is considered a dismiss.
	 * @default 40
	 */
	swipeThreshold?:
		| number
		| ((details: { element: HTMLElement; direction: SwipeDirection }) => number)
		| undefined;
	/**
	 * If provided, swiping will only begin once this returns true.
	 * The predicate is evaluated on start and on subsequent move events while the pointer is down.
	 */
	canStart?:
		| ((position: { x: number; y: number }, details: UseSwipeDismissDetails) => boolean)
		| undefined;
	/**
	 * If true, swiping won't start when the gesture begins within a scrollable element.
	 * This helps avoid conflicts between scrolling content and swipe-to-dismiss.
	 * @default false
	 */
	ignoreScrollableAncestors?: boolean | undefined;
	/**
	 * If false, touch interactions can start swiping on interactive elements
	 * that are ignored during pointer swipes.
	 * @default true
	 */
	ignoreSelectorWhenTouch?: boolean | undefined;
	/**
	 * Whether to apply drag transform and movement styles to the element imperatively during a swipe.
	 * Disable for event-only usage where the consumer drives styling itself.
	 * @default true
	 */
	trackDrag?: boolean | undefined;
	onSwipeStart?: ((event: PointerEvent | TouchEvent) => void) | undefined;
	onProgress?: ((progress: number, details?: UseSwipeDismissProgressDetails) => void) | undefined;
	onCancel?: ((event: PointerEvent | TouchEvent) => void) | undefined;
	/**
	 * Called when the swipe interaction starts or ends.
	 */
	onSwipingChange?: ((swiping: boolean) => void) | undefined;
	/**
	 * Called when the swipe interaction ends. Returning `true` or `false`
	 * overrides the default dismissal behavior.
	 */
	onRelease?:
		| ((details: {
				event: PointerEvent | TouchEvent;
				direction: SwipeDirection | undefined;
				deltaX: number;
				deltaY: number;
				velocityX: number;
				velocityY: number;
				releaseVelocityX: number;
				releaseVelocityY: number;
		  }) => boolean | void)
		| undefined;
	onDismiss?:
		| ((event: PointerEvent | TouchEvent, details: { direction: SwipeDirection }) => void)
		| undefined;
}

export interface UseSwipeDismissReturnValue {
	readonly swiping: boolean;
	readonly swipeDirection: SwipeDirection | undefined;
	readonly dragDismissed: boolean;
	getPointerProps: () => {
		onpointerdown?: ((event: PointerEvent) => void) | undefined;
		onpointermove?: ((event: PointerEvent) => void) | undefined;
		onpointerup?: ((event: PointerEvent) => void) | undefined;
		onpointercancel?: ((event: PointerEvent) => void) | undefined;
	};
	getTouchProps: () => {
		ontouchstart?: ((event: TouchEvent) => void) | undefined;
		ontouchmove?: ((event: TouchEvent) => void) | undefined;
		ontouchend?: ((event: TouchEvent) => void) | undefined;
		ontouchcancel?: ((event: TouchEvent) => void) | undefined;
	};
	moveNative: (nativeEvent: TouchEvent, currentTarget: HTMLElement) => void;
	getDragStyles: () => React.CSSProperties;
	reset: () => void;
}
