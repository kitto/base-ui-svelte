<!-- Ported from mui/base-ui packages/react/src/toast/root/ToastRoot.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../internal/render.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import {
		BASE_UI_SWIPE_IGNORE_SELECTOR,
		LEGACY_SWIPE_IGNORE_SELECTOR,
	} from '../base/react/internals/constants.js';
	import * as ToastRootDataAttributes from '../base/react/toast/root/ToastRootDataAttributes.js';
	import type { ToastRootState } from './types.js';

	export const toastRootStateAttributesMapping: StateAttributesMapping<ToastRootState> = {
		...transitionStatusMapping,
		swipeDirection(value) {
			return value ? { [ToastRootDataAttributes.swipeDirection]: value } : null;
		},
	};

	const SWIPE_THRESHOLD = 40;
	const REVERSE_CANCEL_THRESHOLD = 10;
	const OPPOSITE_DIRECTION_DAMPING_FACTOR = 0.5;
	const MIN_DRAG_THRESHOLD = 1;
	const TOAST_SWIPE_IGNORE_SELECTOR = `${BASE_UI_SWIPE_IGNORE_SELECTOR},${LEGACY_SWIPE_IGNORE_SELECTOR}`;
</script>

<script lang="ts">
	import { flushSync } from 'svelte';
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { inertValue } from '../base/utils/inertValue.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import {
		activeElement,
		closest,
		contains,
		getTarget,
	} from '../base/react/floating-ui-react/utils/element.js';
	import { useToastProviderContext } from '../base/react/toast/provider/ToastProviderContext.svelte.js';
	import { setToastRootContext } from '../base/react/toast/root/ToastRootContext.svelte.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { getDisplacement } from '../base/react/utils/useSwipeDismiss.svelte.js';
	import { getElementTransform } from '../base/react/utils/getElementTransform.js';
	import * as ToastRootCssVars from '../base/react/toast/root/ToastRootCssVars.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastRootProps, ToastSwipeDirection } from './types.js';

	type Direction = ToastSwipeDirection;

	let {
		toast,
		render,
		class: className,
		swipeDirection = ['down', 'right'],
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToastRootProps = $props();

	const isAnchored = $derived(toast.positionerProps?.anchor !== undefined);

	const swipeDirections: Direction[] = $derived.by(() => {
		if (isAnchored) {
			return [];
		}
		return Array.isArray(swipeDirection) ? swipeDirection : [swipeDirection];
	});

	const swipeEnabled = $derived(swipeDirections.length > 0);

	const store = useToastProviderContext();

	let currentSwipeDirection = $state<Direction | undefined>(undefined);
	let isSwiping = $state(false);
	let isRealSwipe = $state(false);
	let dragOffset = $state({ x: 0, y: 0 });
	let initialTransform = $state({ x: 0, y: 0, scale: 1 });
	let titleId = $state<string | undefined>();
	let descriptionId = $state<string | undefined>();
	let lockedDirection = $state<'horizontal' | 'vertical' | null>(null);
	let rootElement = $state<HTMLDivElement | null>(null);

	const rootRef: { current: HTMLDivElement | null } = { current: null };
	let lastToastId: string | undefined;
	let dragStartPos = { x: 0, y: 0 };
	let initialTransformValue = { x: 0, y: 0, scale: 1 };
	let intendedSwipeDirection: Direction | undefined;
	let maxSwipeDisplacement = 0;
	let cancelledSwipe = false;
	let swipeCancelBaseline = { x: 0, y: 0 };
	let isFirstPointerMove = false;
	let dragOffsetValue = { x: 0, y: 0 };
	let activePointerId: number | null = null;
	let dragAbortController: AbortController | null = null;

	function setRootElement(element: HTMLElement | null) {
		rootRef.current = element as HTMLDivElement | null;
		rootElement = element as HTMLDivElement | null;
	}

	const domIndex = $derived(store.useState('toastIndex', toast.id));
	const visibleIndex = $derived(store.useState('toastVisibleIndex', toast.id));
	const offsetY = $derived(store.useState('toastOffsetY', toast.id));
	const focused = $derived(store.useState('focused'));
	const expanded = $derived(store.useState('expanded'));

	useOpenChangeComplete(() => ({
		open: toast.transitionStatus !== 'ending',
		ref: rootRef,
		onComplete() {
			if (toast.transitionStatus === 'ending') {
				store.removeToast(toast.id);
			}
		},
	}));

	// Recalculates the natural height of the toast and updates it in the toast manager.
	// `flushSync` avoids visual flickers when called from observer callbacks.
	// The store ignores this write while the toast is transitioning out.
	function recalculateHeight(sync: boolean = false) {
		const element = rootRef.current;
		if (!element) {
			return;
		}

		const previousHeight = element.style.height;
		element.style.height = 'auto';

		const height = element.offsetHeight;

		element.style.height = previousHeight;

		const toastId = toast.id;
		function update() {
			store.updateToastInternal(toastId, {
				ref: rootRef,
				height,
				transitionStatus: undefined,
			});
		}

		if (sync) {
			flushSync(update);
		} else {
			update();
		}
	}

	// Initialize the toast on mount, and reinitialize when it begins a new lifecycle:
	// re-adding an ending toast retains the same root instance (`{#each}` keyed by `toast.id`), and
	// index-keyed lists can hand an existing instance a different toast.
	useIsoLayoutEffect(
		() => {
			const previousToastId = lastToastId;
			// `recalculateHeight` clears the `starting` status itself, so bail out on the
			// resulting re-run and on the later `ending` one, which the store discards anyway.
			if (toast.transitionStatus !== 'starting' && previousToastId === toast.id) {
				return;
			}

			if (previousToastId !== undefined) {
				// A retained root keeps component-local swipe state from its previous lifecycle;
				// clear it so the toast doesn't stay offset or exit in the swiped direction.
				currentSwipeDirection = undefined;
				initialTransform = { x: 0, y: 0, scale: 1 };
				setResolvedDragOffset({ x: 0, y: 0 });
			}

			lastToastId = toast.id;
			recalculateHeight();
		},
		() => [toast.id, toast.transitionStatus],
	);

	function setResolvedDragOffset(nextDragOffset: { x: number; y: number }) {
		dragOffsetValue = nextDragOffset;
		dragOffset = nextDragOffset;
	}

	useIsoLayoutEffect(
		() => {
			return () => {
				dragAbortController?.abort();
			};
		},
		() => [],
	);

	function applyDirectionalDamping(deltaX: number, deltaY: number) {
		const damp = (delta: number) =>
			delta > 0
				? delta ** OPPOSITE_DIRECTION_DAMPING_FACTOR
				: -(Math.abs(delta) ** OPPOSITE_DIRECTION_DAMPING_FACTOR);

		const dampX =
			(deltaX > 0 && !swipeDirections.includes('right')) ||
			(deltaX < 0 && !swipeDirections.includes('left'));
		const dampY =
			(deltaY > 0 && !swipeDirections.includes('down')) ||
			(deltaY < 0 && !swipeDirections.includes('up'));

		return {
			x: dampX ? damp(deltaX) : deltaX,
			y: dampY ? damp(deltaY) : deltaY,
		};
	}

	function handleSwipeEnd(event: PointerEvent) {
		if (event.pointerId !== activePointerId) {
			return;
		}

		activePointerId = null;
		dragAbortController?.abort();
		dragAbortController = null;
		isSwiping = false;
		isRealSwipe = false;
		lockedDirection = null;

		const resolvedInitialTransform = initialTransformValue;

		if (event.type === 'pointercancel' || cancelledSwipe) {
			setResolvedDragOffset({ x: resolvedInitialTransform.x, y: resolvedInitialTransform.y });
			currentSwipeDirection = undefined;
			return;
		}

		const resolvedDragOffset = dragOffsetValue;
		const deltaX = resolvedDragOffset.x - resolvedInitialTransform.x;
		const deltaY = resolvedDragOffset.y - resolvedInitialTransform.y;
		let dismissDirection: Direction | undefined;

		for (const direction of swipeDirections) {
			if (getDisplacement(direction, deltaX, deltaY) > SWIPE_THRESHOLD) {
				dismissDirection = direction;
				break;
			}
		}

		if (dismissDirection) {
			currentSwipeDirection = dismissDirection;
			store.closeToast(toast.id);
		} else {
			setResolvedDragOffset({ x: resolvedInitialTransform.x, y: resolvedInitialTransform.y });
			currentSwipeDirection = undefined;
		}
	}

	function handlePointerDown(event: PointerEvent & { currentTarget: EventTarget & HTMLElement }) {
		if (event.button !== 0) {
			return;
		}

		if (event.pointerType === 'touch') {
			store.pauseTimers();
		}

		const target = getTarget(event) as HTMLElement | null;

		const isInteractiveElement = closest(
			target,
			`button,a,input,textarea,[role="button"],${TOAST_SWIPE_IGNORE_SELECTOR}`,
		);

		if (isInteractiveElement) {
			return;
		}

		cancelledSwipe = false;
		intendedSwipeDirection = undefined;
		maxSwipeDisplacement = 0;
		activePointerId = event.pointerId;
		dragStartPos = { x: event.clientX, y: event.clientY };
		swipeCancelBaseline = dragStartPos;

		const element = event.currentTarget;

		const transform = getElementTransform(element);
		initialTransformValue = transform;
		initialTransform = transform;
		setResolvedDragOffset({
			x: transform.x,
			y: transform.y,
		});

		store.set('hovering', true);
		isSwiping = true;
		isRealSwipe = false;
		lockedDirection = null;
		isFirstPointerMove = true;

		dragAbortController?.abort();
		const controller = new AbortController();
		dragAbortController = controller;

		const doc = ownerDocument(element);
		doc.addEventListener('pointerup', handleSwipeEnd, { signal: controller.signal });
		doc.addEventListener('pointercancel', handleSwipeEnd, { signal: controller.signal });

		element.setPointerCapture?.(event.pointerId);
	}

	function handlePointerMove(event: PointerEvent) {
		if (event.pointerId !== activePointerId) {
			return;
		}

		// Prevent text selection on Safari
		event.preventDefault();

		if (isFirstPointerMove) {
			// Adjust the starting position to the current position on the first move
			// to account for the delay between pointerdown and the first pointermove on iOS.
			dragStartPos = { x: event.clientX, y: event.clientY };
			isFirstPointerMove = false;
		}

		const { clientY, clientX, movementX, movementY } = event;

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

		let resolvedLockedDirection = lockedDirection;

		if (!isRealSwipe) {
			const movementDistance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
			if (movementDistance >= MIN_DRAG_THRESHOLD) {
				isRealSwipe = true;
				// `lockedDirection` is always reset alongside `isRealSwipe`, so it is
				// still `null` here. Locking is only meaningful when both axes are
				// swipeable; otherwise the single axis already constrains the gesture.
				const hasHorizontal = swipeDirections.includes('left') || swipeDirections.includes('right');
				const hasVertical = swipeDirections.includes('up') || swipeDirections.includes('down');
				if (hasHorizontal && hasVertical) {
					const absX = Math.abs(deltaX);
					const absY = Math.abs(deltaY);
					resolvedLockedDirection = absX > absY ? 'horizontal' : 'vertical';
					lockedDirection = resolvedLockedDirection;
				}
			}
		}

		let candidate: Direction | undefined;
		if (!intendedSwipeDirection) {
			if (resolvedLockedDirection === 'vertical') {
				if (deltaY > 0) {
					candidate = 'down';
				} else if (deltaY < 0) {
					candidate = 'up';
				}
			} else if (resolvedLockedDirection === 'horizontal') {
				if (deltaX > 0) {
					candidate = 'right';
				} else if (deltaX < 0) {
					candidate = 'left';
				}
			} else if (Math.abs(deltaX) >= Math.abs(deltaY)) {
				candidate = deltaX > 0 ? 'right' : 'left';
			} else {
				candidate = deltaY > 0 ? 'down' : 'up';
			}

			if (candidate && swipeDirections.includes(candidate)) {
				intendedSwipeDirection = candidate;
				maxSwipeDisplacement = getDisplacement(candidate, deltaX, deltaY);
				currentSwipeDirection = candidate;
			}
		} else {
			const direction = intendedSwipeDirection;
			const currentDisplacement = getDisplacement(direction, cancelDeltaX, cancelDeltaY);

			if (currentDisplacement > SWIPE_THRESHOLD) {
				cancelledSwipe = false;
				currentSwipeDirection = direction;
			} else if (
				!(swipeDirections.includes('left') && swipeDirections.includes('right')) &&
				!(swipeDirections.includes('up') && swipeDirections.includes('down')) &&
				maxSwipeDisplacement - currentDisplacement >= REVERSE_CANCEL_THRESHOLD
			) {
				// Mark that a change-of-mind has occurred
				cancelledSwipe = true;
			}
		}

		const dampedDelta = applyDirectionalDamping(deltaX, deltaY);
		let newOffsetX = initialTransformValue.x;
		let newOffsetY = initialTransformValue.y;

		const hasHorizontalDir = swipeDirections.includes('left') || swipeDirections.includes('right');
		const hasVerticalDir = swipeDirections.includes('up') || swipeDirections.includes('down');

		if (resolvedLockedDirection !== 'vertical' && hasHorizontalDir) {
			newOffsetX += dampedDelta.x;
		}

		if (resolvedLockedDirection !== 'horizontal' && hasVerticalDir) {
			newOffsetY += dampedDelta.y;
		}

		setResolvedDragOffset({ x: newOffsetX, y: newOffsetY });
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			if (
				!rootRef.current ||
				!contains(rootRef.current, activeElement(ownerDocument(rootRef.current)))
			) {
				return;
			}

			store.closeToast(toast.id);
		}
	}

	$effect(() => {
		const element = rootElement;
		if (!swipeEnabled || !element) {
			return undefined;
		}

		function preventDefaultTouchStart(event: TouchEvent) {
			if (activePointerId === null || !contains(element, getTarget(event) as HTMLElement | null)) {
				return;
			}

			// The pointermove preventDefault is not enough on iOS; this
			// non-passive touchmove listener blocks native scrolling while dragging.
			event.preventDefault();
		}

		return addEventListener(element, 'touchmove', preventDefaultTouchStart as EventListener, {
			passive: false,
		});
	});

	const dragStyles = $derived.by(() => {
		const deltaX = dragOffset.x - initialTransform.x;
		const deltaY = dragOffset.y - initialTransform.y;

		return {
			transition: isSwiping ? 'none' : undefined,
			// While swiping, freeze the element at its current visual transform so it doesn't snap to
			// the end position.
			transform: isSwiping
				? `translateX(${dragOffset.x}px) translateY(${dragOffset.y}px) scale(${initialTransform.scale})`
				: undefined,
			[ToastRootCssVars.swipeMovementX]: `${deltaX}px`,
			[ToastRootCssVars.swipeMovementY]: `${deltaY}px`,
		};
	});

	const isHighPriority = $derived(toast.priority === 'high');

	const defaultProps = $derived({
		role: isHighPriority ? 'alertdialog' : 'dialog',
		tabindex: 0,
		'aria-modal': false,
		'aria-labelledby': titleId,
		'aria-describedby': descriptionId,
		'aria-hidden': isHighPriority && !focused ? true : undefined,
		onpointerdown: swipeEnabled ? handlePointerDown : undefined,
		onpointermove: swipeEnabled ? handlePointerMove : undefined,
		onpointerup: swipeEnabled ? handleSwipeEnd : undefined,
		onpointercancel: swipeEnabled ? handleSwipeEnd : undefined,
		onkeydown: handleKeyDown,
		inert: inertValue(toast.limited),
		style: {
			...dragStyles,
			[ToastRootCssVars.index]: toast.transitionStatus === 'ending' ? domIndex : visibleIndex,
			[ToastRootCssVars.offsetY]: `${offsetY}px`,
			[ToastRootCssVars.height]: toast.height ? `${toast.height}px` : undefined,
		},
	});

	type SetStateAction<T> = T | ((prev: T) => T);

	function setTitleId(value: SetStateAction<string | undefined>) {
		titleId = typeof value === 'function' ? value(titleId) : value;
	}

	function setDescriptionId(value: SetStateAction<string | undefined>) {
		descriptionId = typeof value === 'function' ? value(descriptionId) : value;
	}

	setToastRootContext({
		get toast() {
			return toast;
		},
		setTitleId,
		setDescriptionId,
		recalculateHeight,
		get visibleIndex() {
			return visibleIndex;
		},
		get expanded() {
			return expanded;
		},
	});

	const partState: ToastRootState = $derived({
		transitionStatus: toast.transitionStatus,
		expanded,
		limited: toast.limited || false,
		type: toast.type,
		swiping: isSwiping,
		swipeDirection: currentSwipeDirection,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[setRootElement]}
	stateAttributesMapping={toastRootStateAttributesMapping}
	props={mergeProps(defaultProps, elementProps)}
	{children}
/>
