<!--
	Ported from mui/base-ui packages/react/src/number-field/scrub-area/NumberFieldScrubArea.tsx @ v1.9.0
-->
<script lang="ts">
	import { flushSync } from 'svelte';
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { mergeCleanups } from '../base/utils/mergeCleanups.js';
	import { ownerWindow, ownerDocument } from '../base/utils/owner.js';
	import { platform } from '../base/utils/platform/index.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { getTarget } from '../base/utils/shadowDom.js';
	import { useNumberFieldRootContext } from '../base/react/number-field/root/NumberFieldRootContext.js';
	import { setNumberFieldScrubAreaContext } from '../base/react/number-field/scrub-area/NumberFieldScrubAreaContext.js';
	import { stateAttributesMapping } from '../base/react/number-field/utils/stateAttributesMapping.js';
	import { getViewportRect } from '../base/react/number-field/utils/getViewportRect.js';
	import { createGenericEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NumberFieldScrubAreaProps } from './types.js';

	const SCRUB_AREA_STYLE = 'touch-action: none; -webkit-user-select: none; user-select: none';

	/**
	 * An interactive area where the user can click and drag to change the field value.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Number Field](https://base-ui.com/react/components/number-field)
	 */
	let {
		render,
		class: className,
		direction = 'horizontal',
		pixelSensitivity = 2,
		teleportDistance,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NumberFieldScrubAreaProps = $props();

	const context = useNumberFieldRootContext();
	const {
		setIsScrubbing: setRootScrubbing,
		inputRef,
		focusInput,
		incrementValue,
		allowInputSyncRef,
		getStepAmount,
		onValueCommitted,
		lastChangedValueRef,
		valueRef,
	} = context;
	const disabled = $derived(context.state.disabled);
	const readOnly = $derived(context.state.readOnly);

	const scrubAreaRef: { current: HTMLSpanElement | null } = { current: null };

	const isScrubbingRef = { current: false };
	const didMoveRef = { current: false };
	const pointerDownTargetRef: { current: EventTarget | null } = { current: null };
	const nativeClickReceivedRef = { current: false };
	const scrubAreaCursorRef: { current: HTMLSpanElement | null } = { current: null };
	const virtualCursorCoords = { current: { x: 0, y: 0 } };

	const exitPointerLockTimeout = useTimeout();
	const syntheticClickTimeout = useTimeout();

	let isTouchInput = $state(false);
	let isPointerLockDenied = $state(false);
	let isScrubbing = $state(false);

	function updateCursorTransform(virtualCursor: HTMLSpanElement, x: number, y: number) {
		// Invert the visual viewport scale so the cursor matches the OS cursor, which doesn't
		// scale with the content on pinch-zoom.
		const scale = ownerWindow(virtualCursor).visualViewport?.scale ?? 1;
		virtualCursor.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 / scale})`;
	}

	function onScrub({ movementX, movementY }: PointerEvent) {
		const virtualCursor = scrubAreaCursorRef.current;
		const scrubAreaEl = scrubAreaRef.current;

		if (!virtualCursor || !scrubAreaEl) {
			return;
		}

		const rect = getViewportRect(teleportDistance, scrubAreaEl);

		const coords = virtualCursorCoords.current;

		// Wrap the cursor to the opposite edge when its center crosses a viewport bound.
		const wrap = (coord: number, halfSize: number, low: number, high: number) => {
			if (coord + halfSize < low) {
				return high - halfSize;
			}
			if (coord + halfSize > high) {
				return low - halfSize;
			}
			return coord;
		};

		const newCoords = {
			x: wrap(
				Math.round(coords.x + movementX),
				virtualCursor.offsetWidth / 2,
				rect.left,
				rect.right,
			),
			y: wrap(
				Math.round(coords.y + movementY),
				virtualCursor.offsetHeight / 2,
				rect.top,
				rect.bottom,
			),
		};

		virtualCursorCoords.current = newCoords;

		updateCursorTransform(virtualCursor, newCoords.x, newCoords.y);
	}

	function onScrubbingChange(scrubbingValue: boolean, { clientX, clientY }: PointerEvent) {
		flushSync(() => {
			isScrubbing = scrubbingValue;
			setRootScrubbing(scrubbingValue);
		});

		const virtualCursor = scrubAreaCursorRef.current;
		if (!virtualCursor || !scrubbingValue) {
			return;
		}

		const initialCoords = {
			x: clientX - virtualCursor.offsetWidth / 2,
			y: clientY - virtualCursor.offsetHeight / 2,
		};

		virtualCursorCoords.current = initialCoords;

		updateCursorTransform(virtualCursor, initialCoords.x, initialCoords.y);
	}

	$effect(function registerGlobalScrubbingEventListeners() {
		// Only listen while actively scrubbing; avoids unrelated pointerup events committing.
		if (!inputRef.current || disabled || readOnly || !isScrubbing) {
			return undefined;
		}

		const currentDirection = direction;
		const currentPixelSensitivity = pixelSensitivity;

		let cumulativeDelta = 0;

		function handleScrubPointerUp(event: PointerEvent) {
			function handler() {
				try {
					ownerDocument(scrubAreaRef.current).exitPointerLock();
				} catch {
					// Ignore errors.
				} finally {
					isScrubbingRef.current = false;
					onScrubbingChange(false, event);
					onValueCommitted(
						lastChangedValueRef.current ?? valueRef.current,
						createGenericEventDetails(REASONS.scrub, event),
					);

					// Dispatch a click if no movement happened. While the pointer is locked, the
					// browser targets its click at the lock element instead of the scrub area.
					// Without a lock (WebKit, or a denied request) the native click still arrives,
					// and it is dispatched after pointerup in the same task, so wait one task and
					// only synthesize the click if the native one didn't reach the scrub area.
					const pointerDownTarget = pointerDownTargetRef.current;
					const input = inputRef.current;
					if (!didMoveRef.current && pointerDownTarget != null && input) {
						const MouseEventConstructor = ownerWindow(input).MouseEvent;
						syntheticClickTimeout.start(0, () => {
							if (nativeClickReceivedRef.current) {
								return;
							}
							pointerDownTarget.dispatchEvent(
								new MouseEventConstructor('click', {
									bubbles: true,
									cancelable: true,
								}),
							);
						});
					}

					didMoveRef.current = false;
					pointerDownTargetRef.current = null;
				}
			}

			if (platform.engine.gecko) {
				// Firefox needs a small delay here when soft-clicking as the pointer
				// lock will not release otherwise.
				exitPointerLockTimeout.start(20, handler);
			} else {
				handler();
			}
		}

		function handleScrubPointerMove(event: PointerEvent) {
			// The ref is the source of truth for whether a pointer is actually down.
			if (!isScrubbingRef.current) {
				return;
			}

			// Prevent text selection.
			event.preventDefault();

			onScrub(event);

			const { movementX, movementY } = event;

			cumulativeDelta += currentDirection === 'vertical' ? movementY : movementX;

			if (Math.abs(cumulativeDelta) >= currentPixelSensitivity) {
				cumulativeDelta = 0;
				didMoveRef.current = true;
				const dValue = currentDirection === 'vertical' ? -movementY : movementX;
				const stepAmount = getStepAmount(event);
				const rawAmount = dValue * stepAmount;

				if (rawAmount !== 0) {
					allowInputSyncRef.current = true;
					incrementValue(Math.abs(rawAmount), {
						direction: rawAmount >= 0 ? 1 : -1,
						event,
						reason: REASONS.scrub,
					});
				}
			}
		}

		const win = ownerWindow(inputRef.current);
		const unsubscribe = mergeCleanups(
			addEventListener(win, 'pointerup', handleScrubPointerUp, true),
			addEventListener(win, 'pointermove', handleScrubPointerMove, true),
		);

		return () => {
			exitPointerLockTimeout.clear();
			unsubscribe();
		};
	});

	// If the scrub area unmounts mid-scrub, release pointer lock and clear the root's scrubbing
	// state so it doesn't stay locked or stuck. (No commit: there's no pointer release here.)
	$effect(() => () => {
		if (isScrubbingRef.current) {
			isScrubbingRef.current = false;
			setRootScrubbing(false);
			try {
				ownerDocument(scrubAreaRef.current).exitPointerLock();
			} catch {
				// Ignore errors.
			}
		}
	});

	// Prevent scrolling using touch input when scrubbing.
	$effect(function registerScrubberTouchPreventListener() {
		const element = scrubAreaRef.current;
		if (!element || disabled || readOnly) {
			return undefined;
		}

		function handleTouchStart(event: TouchEvent) {
			if (event.touches.length === 1) {
				event.preventDefault();
			}
		}

		return addEventListener(element, 'touchstart', handleTouchStart);
	});

	async function handlePointerDown(event: PointerEvent) {
		if (event.defaultPrevented || readOnly || event.button || disabled) {
			return;
		}

		const isTouch = event.pointerType === 'touch';
		isTouchInput = isTouch;

		if (event.pointerType === 'mouse') {
			event.preventDefault();
			focusInput();
		}

		isScrubbingRef.current = true;
		didMoveRef.current = false;
		nativeClickReceivedRef.current = false;
		syntheticClickTimeout.clear();
		pointerDownTargetRef.current = getTarget(event);
		onScrubbingChange(true, event);

		// WebKit causes significant layout shift with the native message, so we can't use it.
		if (!isTouch && !platform.engine.webkit) {
			try {
				// Avoid non-deterministic errors in testing environments. This error sometimes
				// appears:
				// "The root document of this element is not valid for pointer lock."
				await ownerDocument(scrubAreaRef.current).body.requestPointerLock();
				isPointerLockDenied = false;
			} catch {
				isPointerLockDenied = true;
			} finally {
				// Re-emit the scrubbing state to reflect the resolved pointer-lock result on the cursor.
				if (isScrubbingRef.current) {
					onScrubbingChange(true, event);
				}
			}
		}
	}

	const defaultProps = {
		role: 'presentation',
		style: SCRUB_AREA_STYLE,
		onclickcapture() {
			nativeClickReceivedRef.current = true;
		},
		onpointerdown: handlePointerDown,
	};

	setNumberFieldScrubAreaContext({
		get isScrubbing() {
			return isScrubbing;
		},
		get isTouchInput() {
			return isTouchInput;
		},
		get isPointerLockDenied() {
			return isPointerLockDenied;
		},
		scrubAreaCursorRef,
	});
</script>

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	refs={[scrubAreaRef]}
	{stateAttributesMapping}
	props={mergeProps(defaultProps, elementProps)}
	{children}
/>
