<!-- Ported from mui/base-ui packages/react/src/drawer/swipe-area/DrawerSwipeArea.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import * as DrawerSwipeAreaDataAttributes from '../base/react/drawer/swipe-area/DrawerSwipeAreaDataAttributes.js';
	import type { DrawerSwipeDirection } from '../base/react/drawer/root/DrawerRootContext.svelte.js';
	import type { DrawerSwipeAreaState } from './types.js';

	const DEFAULT_SWIPE_OPEN_RATIO = 0.5;
	const MIN_SWIPE_START_DISTANCE = 1;
	const VELOCITY_THRESHOLD = 0.1;
	const FALLBACK_SWIPE_OPEN_THRESHOLD = 40;

	const SWIPE_AREA_OPEN_HOOK: Record<string, string> = {
		[DrawerSwipeAreaDataAttributes.open]: '',
	};

	const SWIPE_AREA_CLOSED_HOOK: Record<string, string> = {
		[DrawerSwipeAreaDataAttributes.closed]: '',
	};

	const SWIPE_AREA_SWIPING_HOOK: Record<string, string> = {
		[DrawerSwipeAreaDataAttributes.swiping]: '',
	};

	const SWIPE_AREA_DISABLED_HOOK: Record<string, string> = {
		[DrawerSwipeAreaDataAttributes.disabled]: '',
	};

	const stateAttributesMapping: StateAttributesMapping<DrawerSwipeAreaState> = {
		open(value) {
			return value ? SWIPE_AREA_OPEN_HOOK : SWIPE_AREA_CLOSED_HOOK;
		},
		swiping(value) {
			return value ? SWIPE_AREA_SWIPING_HOOK : null;
		},
		swipeDirection(value) {
			return { [DrawerSwipeAreaDataAttributes.swipeDirection]: value };
		},
		disabled(value) {
			return value ? SWIPE_AREA_DISABLED_HOOK : null;
		},
	};

	const oppositeSwipeDirection: Record<DrawerSwipeDirection, DrawerSwipeDirection> = {
		up: 'down',
		down: 'up',
		left: 'right',
		right: 'left',
	};

	function resolveTouchAction(direction: DrawerSwipeDirection) {
		return direction === 'left' || direction === 'right' ? 'pan-y' : 'pan-x';
	}
</script>

<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { NOOP } from '../base/utils/empty.js';
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { getDisplacement, useSwipeDismiss } from '../base/react/utils/useSwipeDismiss.svelte.js';
	import { getElementTransform } from '../base/react/utils/getElementTransform.js';
	import * as DrawerPopupCssVars from '../base/react/drawer/popup/DrawerPopupCssVars.js';
	import * as DrawerPopupDataAttributes from '../base/react/drawer/popup/DrawerPopupDataAttributes.js';
	import * as DrawerBackdropCssVars from '../base/react/drawer/backdrop/DrawerBackdropCssVars.js';
	import { useDrawerRootContext } from '../base/react/drawer/root/DrawerRootContext.svelte.js';
	import { useTriggerRegistration } from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useDrawerProviderContext } from '../base/react/drawer/provider/DrawerProviderContext.svelte.js';
	import { isVirtualClick } from '../base/react/floating-ui-react/utils/event.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DrawerSwipeAreaProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled = false,
		swipeDirection: swipeDirectionProp,
		id: idProp,
		children,
		...elementProps
	}: DrawerSwipeAreaProps = $props();

	const uid = $props.id();
	const store = useDialogRootContext();
	const drawerRootContext = useDrawerRootContext();
	const { swipeAreaActiveRef } = drawerRootContext;
	const providerContext = useDrawerProviderContext();

	let swipeActive = $state.raw(false);

	const swipeAreaRef: { current: HTMLElement | null } = { current: null };
	let swipeStartEvent: PointerEvent | TouchEvent | null = null;
	let openedBySwipe = false;
	const dragDelta = { x: 0, y: 0 };
	let closedOffset: number | null = null;
	let appliedSwipeStyles = false;
	let swipePopupElement: HTMLElement | null = null;
	let swipeBackdropElement: HTMLElement | null = null;
	let popupTransition: string | null = null;
	let releaseGuardCleanup: (event?: MouseEvent) => void = NOOP;

	const swipeAreaId = $derived(useBaseUiId(idProp ?? undefined, uid));
	const registerTrigger = useTriggerRegistration(
		() => swipeAreaId,
		() => store,
	);

	// `registerTrigger` is stable, so the ref does not re-fire when the id changes: re-register the
	// rendered element here instead.
	useIsoLayoutEffect(
		() => {
			registerTrigger(swipeAreaRef.current);
			return () => registerTrigger(null);
		},
		() => [registerTrigger, swipeAreaId, store],
	);

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const popupElementState = $derived(store.useState('popupElement'));

	function resetDragDelta() {
		dragDelta.x = 0;
		dragDelta.y = 0;
	}

	const resolvedSwipeDirection = $derived(
		swipeDirectionProp ?? oppositeSwipeDirection[drawerRootContext.swipeDirection],
	);
	const dismissDirection = $derived(oppositeSwipeDirection[resolvedSwipeDirection]);
	const enabled = $derived(!disabled && (!open || swipeActive));

	function disableDismissForSwipe() {
		releaseGuardCleanup();
		store.context.outsidePressEnabledRef.current = false;
	}

	function enableDismissAfterRelease() {
		releaseGuardCleanup();

		const doc = ownerDocument(swipeAreaRef.current);

		function restore(event?: MouseEvent) {
			// The gesture's trailing release click is the one physical click with no `pointerdown` of
			// its own. Ignore it and keep waiting, so it cannot dismiss the drawer it just opened,
			// while a click-only activation (keyboard or assistive tech) still re-enables in time.
			if (event?.type === 'click' && event.detail !== 0 && !isVirtualClick(event)) {
				return;
			}

			releaseGuardCleanup = NOOP;
			doc.removeEventListener('pointerdown', restore, true);
			doc.removeEventListener('click', restore, true);
			store.context.outsidePressEnabledRef.current = true;
		}

		// The pointerup that ends a swipe-open gesture synthesizes a `click`. When the drag released
		// outside the popup (e.g. it was dragged past the popup's size), that click would be treated as
		// an outside press and immediately dismiss the drawer that was just opened. Keep outside-press
		// dismissal disabled until the next interaction that isn't that release click: a deliberate
		// outside press starts with a `pointerdown`, and a click-only activation (keyboard or
		// assistive tech) is distinguishable from a physical release. This is deterministic, unlike
		// re-enabling on a timer that can race the synthesized click and dismiss at random.
		//
		// `restore` runs in document capture, ahead of floating-ui's own outside-press check (which
		// happens on the event target, after capture), so the triggering press still dismisses.
		releaseGuardCleanup = restore;
		doc.addEventListener('pointerdown', restore, true);
		doc.addEventListener('click', restore, true);
	}

	function getPopupSize(popupElement: HTMLElement) {
		const isHorizontal = dismissDirection === 'left' || dismissDirection === 'right';
		const size = isHorizontal ? popupElement.offsetWidth : popupElement.offsetHeight;
		if (size <= 0) {
			return null;
		}

		return size;
	}

	function resolvePopupSize() {
		const popupElement = store.context.popupRef.current;
		return popupElement ? getPopupSize(popupElement) : null;
	}

	function resolveClosedOffset(popupElement: HTMLElement) {
		const offset = getPopupSize(popupElement);
		if (offset == null) {
			return null;
		}

		const isHorizontal = dismissDirection === 'left' || dismissDirection === 'right';
		const transform = getElementTransform(popupElement);
		const transformOffset = isHorizontal ? transform.x : transform.y;
		if (Number.isFinite(transformOffset) && Math.abs(transformOffset) > 0.5) {
			return Math.min(offset, Math.abs(transformOffset));
		}

		return offset;
	}

	function resolveSwipeOpenThreshold() {
		const popupSize = resolvePopupSize();
		if (popupSize == null) {
			return FALLBACK_SWIPE_OPEN_THRESHOLD;
		}

		return popupSize * DEFAULT_SWIPE_OPEN_RATIO;
	}

	function applySwipeMovement() {
		const popupElement = store.context.popupRef.current;
		if (!popupElement) {
			return;
		}

		if (!store.select('open') || !store.select('mounted')) {
			return;
		}

		if (closedOffset == null) {
			closedOffset = resolveClosedOffset(popupElement);
		}

		const resolvedClosedOffset = closedOffset;
		if (resolvedClosedOffset === null) {
			return;
		}

		const frontmostHeight = drawerRootContext.frontmostHeight;
		const { x, y } = dragDelta;
		const displacement = getDisplacement(resolvedSwipeDirection, x, y);
		const clampedDisplacement = Math.max(0, displacement);
		const dampedDisplacement =
			clampedDisplacement > resolvedClosedOffset
				? resolvedClosedOffset + Math.sqrt(clampedDisplacement - resolvedClosedOffset)
				: clampedDisplacement;
		const remaining = resolvedClosedOffset - dampedDisplacement;
		const directionSign = dismissDirection === 'left' || dismissDirection === 'up' ? -1 : 1;
		const movement = remaining * directionSign;
		const isHorizontal = dismissDirection === 'left' || dismissDirection === 'right';
		const movementX = isHorizontal ? movement : 0;
		const movementY = isHorizontal ? 0 : movement;
		const openProgress = Math.max(0, Math.min(1, clampedDisplacement / resolvedClosedOffset));
		const backdropProgress = Math.max(0, Math.min(1, 1 - openProgress));

		popupElement.style.setProperty(DrawerPopupCssVars.swipeMovementX, `${movementX}px`);
		popupElement.style.setProperty(DrawerPopupCssVars.swipeMovementY, `${movementY}px`);
		popupElement.setAttribute(DrawerPopupDataAttributes.swiping, '');
		swipePopupElement = popupElement;
		if (popupTransition === null) {
			popupTransition = popupElement.style.transition;
		}
		popupElement.style.transition = 'none';

		const backdropElement = store.context.backdropRef.current;
		if (backdropElement) {
			backdropElement.setAttribute(DrawerPopupDataAttributes.swiping, '');
			swipeBackdropElement = backdropElement;
			backdropElement.style.setProperty(DrawerBackdropCssVars.swipeProgress, `${backdropProgress}`);
			if (openProgress > 0 && frontmostHeight > 0) {
				backdropElement.style.setProperty(DrawerPopupCssVars.height, `${frontmostHeight}px`);
			} else {
				backdropElement.style.removeProperty(DrawerPopupCssVars.height);
			}
		}

		providerContext?.visualStateStore.set({
			swipeProgress: openProgress,
			frontmostHeight: openProgress > 0 ? frontmostHeight : 0,
		});
		appliedSwipeStyles = true;
		swipeAreaActiveRef.current = true;
	}

	function clearSwipeStyles() {
		const popupElement = swipePopupElement;
		if (popupElement) {
			popupElement.style.removeProperty(DrawerPopupCssVars.swipeMovementX);
			popupElement.style.removeProperty(DrawerPopupCssVars.swipeMovementY);
			popupElement.removeAttribute(DrawerPopupDataAttributes.swiping);
		}

		if (popupElement && popupTransition !== null) {
			popupElement.style.transition = popupTransition;
			popupTransition = null;
		}

		const backdropElement = swipeBackdropElement;
		if (backdropElement) {
			backdropElement.removeAttribute(DrawerPopupDataAttributes.swiping);
			backdropElement.style.setProperty(DrawerBackdropCssVars.swipeProgress, '0');
			backdropElement.style.removeProperty(DrawerPopupCssVars.height);
		}

		providerContext?.visualStateStore.set({ swipeProgress: 0, frontmostHeight: 0 });
		appliedSwipeStyles = false;
		swipePopupElement = null;
		swipeBackdropElement = null;
		swipeAreaActiveRef.current = false;
	}

	function openDrawer(event?: PointerEvent | TouchEvent) {
		openedBySwipe = true;
		store.setOpen(true, createChangeEventDetails(REASONS.swipe, event, swipeAreaRef.current!));
	}

	function closeDrawer(event?: PointerEvent | TouchEvent) {
		store.setOpen(false, createChangeEventDetails(REASONS.swipe, event, swipeAreaRef.current!));
	}

	function resetSwipeInteractionState() {
		swipeStartEvent = null;
		openedBySwipe = false;
		closedOffset = null;
		swipeActive = false;
	}

	function finishSwipeInteraction() {
		resetSwipeInteractionState();
		enableDismissAfterRelease();
		resetDragDelta();
		clearSwipeStyles();
	}

	const swipe = useSwipeDismiss(() => ({
		enabled,
		directions: [resolvedSwipeDirection],
		elementRef: swipeAreaRef,
		trackDrag: false,
		movementCssVars: {
			x: DrawerPopupCssVars.swipeMovementX,
			y: DrawerPopupCssVars.swipeMovementY,
		},
		onSwipeStart(event) {
			disableDismissForSwipe();
			swipeStartEvent = event;
			openedBySwipe = false;
			swipeActive = true;
			resetDragDelta();
		},
		onProgress(_progress, details) {
			if (!details) {
				return;
			}

			if (!swipeStartEvent) {
				return;
			}

			dragDelta.x = details.deltaX;
			dragDelta.y = details.deltaY;

			if (details.direction !== resolvedSwipeDirection) {
				return;
			}

			const displacement = getDisplacement(resolvedSwipeDirection, details.deltaX, details.deltaY);
			if (!openedBySwipe && displacement < MIN_SWIPE_START_DISTANCE) {
				return;
			}

			if (!openedBySwipe && !store.select('open')) {
				openDrawer(swipeStartEvent);
			}

			applySwipeMovement();
		},
		onRelease({ event, direction, deltaX, deltaY, releaseVelocityX, releaseVelocityY }) {
			const displacement = getDisplacement(resolvedSwipeDirection, deltaX, deltaY);
			const releaseVelocity = getDisplacement(
				resolvedSwipeDirection,
				releaseVelocityX,
				releaseVelocityY,
			);
			const threshold = resolveSwipeOpenThreshold();
			const hasEnoughDistance = displacement >= threshold;
			const hasEnoughVelocity = releaseVelocity >= VELOCITY_THRESHOLD;
			const shouldOpen =
				direction === resolvedSwipeDirection &&
				(hasEnoughDistance || hasEnoughVelocity) &&
				!disabled;

			if (shouldOpen) {
				if (!store.select('open')) {
					openDrawer(event);
				}
			} else if (openedBySwipe && store.select('open')) {
				closeDrawer(event);
			}

			finishSwipeInteraction();

			return false;
		},
		onCancel: finishSwipeInteraction,
	}));

	// The commit that opens the drawer re-renders the popup, resetting `--swipe-movement-*` to `0px`
	// (the viewport isn't swiping). Re-assert after the DOM mutation but before paint.
	// Svelte: React runs this after every commit; here it re-runs on the state those commits change.
	useIsoLayoutEffect(
		() => {
			if (swipeActive && appliedSwipeStyles) {
				applySwipeMovement();
			}
		},
		() => [swipeActive, open, mounted, popupElementState, drawerRootContext.frontmostHeight],
	);

	useIsoLayoutEffect(
		() => {
			if (!enabled) {
				if (swipeActive) {
					enableDismissAfterRelease();
				}
				swipe.reset();
				resetDragDelta();
				clearSwipeStyles();
				resetSwipeInteractionState();
			}
		},
		() => [enabled, swipeActive],
	);

	$effect(() => {
		return () => {
			releaseGuardCleanup();
			store.context.outsidePressEnabledRef.current = true;
		};
	});

	const partState: DrawerSwipeAreaState = $derived({
		open,
		swiping: swipe.swiping,
		swipeDirection: resolvedSwipeDirection,
		disabled,
	});

	const swipePointerProps = $derived(swipe.getPointerProps());
	const swipeTouchProps = $derived(swipe.getTouchProps());

	function handleSwipeAreaRef(element: HTMLElement | null) {
		swipeAreaRef.current = element;
		registerTrigger(element);
	}
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[handleSwipeAreaRef]}
	{stateAttributesMapping}
	props={mergeProps(
		{
			role: 'presentation',
			'aria-hidden': true,
			style: {
				pointerEvents: !enabled ? 'none' : undefined,
				touchAction: resolveTouchAction(resolvedSwipeDirection),
			},
			onpointerdown(event: PointerEvent) {
				if (event.pointerType === 'touch') {
					return;
				}
				swipePointerProps.onpointerdown?.(event);

				// Prevent native text selection/drag gestures from competing with swipe-open dragging.
				if (event.cancelable) {
					event.preventDefault();
				}
			},
			onpointermove(event: PointerEvent) {
				if (event.pointerType === 'touch') {
					return;
				}
				swipePointerProps.onpointermove?.(event);
			},
			onpointerup(event: PointerEvent) {
				if (event.pointerType === 'touch') {
					return;
				}
				swipePointerProps.onpointerup?.(event);
			},
			onpointercancel(event: PointerEvent) {
				if (event.pointerType === 'touch') {
					return;
				}
				swipePointerProps.onpointercancel?.(event);
			},
		},
		swipeTouchProps,
		swipeAreaId ? { id: swipeAreaId } : undefined,
		elementProps,
	)}
	{children}
/>
