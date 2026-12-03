<!-- Ported from mui/base-ui packages/react/src/navigation-menu/trigger/NavigationMenuTrigger.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { HandleCloseContextBase } from '../base/react/floating-ui-react/hooks/useHoverShared.js';

	const DEFAULT_SIZE = { width: 0, height: 0 };

	function getPlacementFromElements(
		domReferenceElement: Element,
		floatingElement: HTMLElement,
	): HandleCloseContextBase['placement'] {
		const referenceRect = domReferenceElement.getBoundingClientRect();
		const floatingRect = floatingElement.getBoundingClientRect();
		const referenceCenterX = referenceRect.left + referenceRect.width / 2;
		const referenceCenterY = referenceRect.top + referenceRect.height / 2;
		const floatingCenterX = floatingRect.left + floatingRect.width / 2;
		const floatingCenterY = floatingRect.top + floatingRect.height / 2;
		const deltaX = floatingCenterX - referenceCenterX;
		const deltaY = floatingCenterY - referenceCenterY;

		if (Math.abs(deltaX) >= Math.abs(deltaY)) {
			return deltaX >= 0 ? 'right' : 'left';
		}

		return deltaY >= 0 ? 'bottom' : 'top';
	}

	function getHandleCloseContext(
		domReferenceElement: Element,
		floatingElement: HTMLElement,
		nodeId: string | undefined,
	): HandleCloseContextBase {
		return {
			placement: getPlacementFromElements(domReferenceElement, floatingElement),
			elements: {
				domReference: domReferenceElement,
				floating: floatingElement,
			},
			nodeId,
		};
	}
</script>

<script lang="ts">
	import { flushSync, untrack } from 'svelte';
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { ownerWindow } from '../base/utils/owner.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useAnimationFrame } from '../base/utils/useAnimationFrame.js';
	import { useValueAsRef } from '../base/utils/useValueAsRef.svelte.js';
	import { EMPTY_ARRAY } from '../base/utils/empty.js';
	import { safePolygon } from '../base/react/floating-ui-react/safePolygon.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useFloatingRootContext } from '../base/react/floating-ui-react/hooks/useFloatingRootContext.svelte.js';
	import { useFloatingTree } from '../base/react/floating-ui-react/components/FloatingTree.svelte.js';
	import { useHoverReferenceInteraction } from '../base/react/floating-ui-react/hooks/useHoverReferenceInteraction.svelte.js';
	import {
		applySafePolygonPointerEventsMutation,
		clearSafePolygonPointerEventsMutation,
		useHoverInteractionSharedState,
	} from '../base/react/floating-ui-react/hooks/useHoverInteractionSharedState.js';
	import {
		closest,
		contains,
		getTabbableNearElement,
		getNextTabbable,
		getPreviousTabbable,
		isOutsideEvent,
		stopEvent,
	} from '../base/react/floating-ui-react/utils.js';
	import { useNavigationMenuItemContext } from '../base/react/navigation-menu/item/NavigationMenuItemContext.svelte.js';
	import {
		useNavigationMenuRootContext,
		useNavigationMenuTreeContext,
		type NavigationMenuRootChangeEventDetails,
	} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		ownerVisuallyHidden,
		PATIENT_CLICK_THRESHOLD,
	} from '../base/react/internals/constants.js';
	import FocusGuard from '../base/react/utils/FocusGuard.svelte';
	import { pressableTriggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import * as TransitionStatusDataAttributes from '../base/react/internals/TransitionStatusDataAttributes.js';
	import { isOutsideMenuEvent } from '../base/react/navigation-menu/utils/isOutsideMenuEvent.js';
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { useAnimationsFinished } from '../base/react/internals/useAnimationsFinished.js';
	import { getCssDimensions } from '../base/react/utils/getCssDimensions.js';
	import { NAVIGATION_MENU_TRIGGER_IDENTIFIER } from '../base/react/navigation-menu/utils/constants.js';
	import { setSharedFixedSize } from '../base/react/navigation-menu/utils/setSharedFixedSize.js';
	import { useNavigationMenuDismissContext } from '../base/react/navigation-menu/list/NavigationMenuDismissContext.svelte.js';
	import * as NavigationMenuPopupCssVars from '../base/react/navigation-menu/popup/NavigationMenuPopupCssVars.js';
	import * as NavigationMenuPositionerCssVars from '../base/react/navigation-menu/positioner/NavigationMenuPositionerCssVars.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import type { NavigationMenuTriggerProps, NavigationMenuTriggerState } from './types.js';

	let {
		render,
		class: className,
		style,
		nativeButton = true,
		disabled = false,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuTriggerProps = $props();

	const uid = $props.id();
	const root = useNavigationMenuRootContext();
	const item = useNavigationMenuItemContext();
	const getNodeId = useNavigationMenuTreeContext();
	const tree = useFloatingTree();
	const getDismissProps = useNavigationMenuDismissContext();
	const direction = useDirection();

	const stickIfOpenTimeout = useTimeout();
	const mutationFrame = useAnimationFrame();
	const resizeFrame = useAnimationFrame();
	const sizeFrame = useAnimationFrame();

	let triggerElement = $state.raw<HTMLElement | null>(null);
	let stickIfOpen = $state(true);
	let pointerType = $state<'mouse' | 'touch' | 'pen' | ''>('');

	const triggerElementRef = { current: null as HTMLElement | null };
	let prevSize = DEFAULT_SIZE;
	let skipAutoSizeSync = false;

	const value = $derived(root.value);
	const open = $derived(root.open);
	const itemValue = $derived(item.value);
	const popupElement = $derived(root.popupElement);
	const positionerElement = $derived(root.positionerElement);
	const viewportElement = $derived(root.viewportElement);
	const nested = root.nested;
	const transitionStatus = $derived(root.transitionStatus);

	const isActiveItem = $derived(open && value === itemValue);
	const isActiveItemRef = useValueAsRef(() => isActiveItem);
	const interactionsEnabled = $derived((positionerElement != null || value == null) && !disabled);
	const hoverFloatingElement = $derived(positionerElement || viewportElement);
	const hoverInteractionsEnabled = $derived(
		(hoverFloatingElement != null || value == null) && !disabled,
	);

	const runOnceAnimationsFinish = useAnimationsFinished(() => root.popupElement);

	function handleTriggerElement(element: HTMLElement | null) {
		triggerElementRef.current = element;
		triggerElement = element;
	}

	function cancelAutoSizeReset(force = false) {
		const reset = root.popupAutoSizeResetRef.current;
		if (!force && reset.owner !== untrack(() => itemValue)) {
			return;
		}

		reset.abortController?.abort();
		reset.abortController = null;
		reset.owner = null;
	}

	useIsoLayoutEffect(
		() => {
			if (isActiveItem) {
				return;
			}

			mutationFrame.cancel();
			sizeFrame.cancel();
			cancelAutoSizeReset();
		},
		() => [isActiveItem],
	);

	function setAutoSizes(element: HTMLElement) {
		element.style.setProperty(NavigationMenuPopupCssVars.popupWidth, 'auto');
		element.style.setProperty(NavigationMenuPopupCssVars.popupHeight, 'auto');
	}

	function clearFixedSizes(popup: HTMLElement, positioner: HTMLElement) {
		popup.style.removeProperty(NavigationMenuPopupCssVars.popupWidth);
		popup.style.removeProperty(NavigationMenuPopupCssVars.popupHeight);
		positioner.style.removeProperty(NavigationMenuPositionerCssVars.positionerWidth);
		positioner.style.removeProperty(NavigationMenuPositionerCssVars.positionerHeight);
	}

	function scheduleAutoSizeReset(popup: HTMLElement) {
		cancelAutoSizeReset(true);

		const abortController = new AbortController();
		const reset = root.popupAutoSizeResetRef.current;
		reset.abortController = abortController;
		reset.owner = untrack(() => itemValue);

		runOnceAnimationsFinish(() => {
			reset.abortController = null;
			reset.owner = null;
			setAutoSizes(popup);
		}, abortController.signal);
	}

	function handleValueChange(
		popup: HTMLElement,
		positioner: HTMLElement,
		currentWidth: number,
		currentHeight: number,
	) {
		cancelAutoSizeReset(true);

		clearFixedSizes(popup, positioner);

		const { width, height } = getCssDimensions(popup);
		const measuredWidth = width || prevSize.width;
		const measuredHeight = height || prevSize.height;

		if (currentHeight === 0 || currentWidth === 0) {
			currentWidth = measuredWidth;
			currentHeight = measuredHeight;
		}

		popup.style.setProperty(NavigationMenuPopupCssVars.popupWidth, `${currentWidth}px`);
		popup.style.setProperty(NavigationMenuPopupCssVars.popupHeight, `${currentHeight}px`);
		positioner.style.setProperty(
			NavigationMenuPositionerCssVars.positionerWidth,
			`${measuredWidth}px`,
		);
		positioner.style.setProperty(
			NavigationMenuPositionerCssVars.positionerHeight,
			`${measuredHeight}px`,
		);

		sizeFrame.request(() => {
			if (!isActiveItemRef.current) {
				return;
			}

			popup.style.setProperty(NavigationMenuPopupCssVars.popupWidth, `${measuredWidth}px`);
			popup.style.setProperty(NavigationMenuPopupCssVars.popupHeight, `${measuredHeight}px`);

			scheduleAutoSizeReset(popup);
		});
	}

	function handleInterruptedMutationResize(
		popup: HTMLElement,
		positioner: HTMLElement,
		currentWidth: number,
		currentHeight: number,
	) {
		sizeFrame.cancel();
		mutationFrame.cancel();
		cancelAutoSizeReset(true);

		if (currentWidth === 0 || currentHeight === 0) {
			return;
		}

		setSharedFixedSize(popup, positioner, currentWidth, currentHeight);

		mutationFrame.request(() => {
			mutationFrame.request(() => {
				clearFixedSizes(popup, positioner);

				const { width, height } = getCssDimensions(popup);
				const measuredWidth = width || currentWidth;
				const measuredHeight = height || currentHeight;

				setSharedFixedSize(popup, positioner, currentWidth, currentHeight);

				sizeFrame.request(() => {
					if (!isActiveItemRef.current) {
						return;
					}

					setSharedFixedSize(popup, positioner, measuredWidth, measuredHeight);
					scheduleAutoSizeReset(popup);
				});
			});
		});
	}

	function syncCurrentSize(popup: HTMLElement, positioner: HTMLElement) {
		sizeFrame.cancel();
		cancelAutoSizeReset(true);

		clearFixedSizes(popup, positioner);

		const { width, height } = getCssDimensions(popup);

		if (width === 0 || height === 0) {
			return;
		}

		prevSize = { width, height };
		setAutoSizes(popup);
		positioner.style.setProperty(NavigationMenuPositionerCssVars.positionerWidth, `${width}px`);
		positioner.style.setProperty(NavigationMenuPositionerCssVars.positionerHeight, `${height}px`);
	}

	function getMutationBaseline(popup: HTMLElement) {
		const popupWidth = popup.style.getPropertyValue(NavigationMenuPopupCssVars.popupWidth);
		const popupHeight = popup.style.getPropertyValue(NavigationMenuPopupCssVars.popupHeight);
		const isResizing =
			popupWidth !== '' && popupWidth !== 'auto' && popupHeight !== '' && popupHeight !== 'auto';

		if (!isResizing) {
			return { size: prevSize, syncPositioner: false };
		}

		return {
			size: {
				width: popup.offsetWidth || prevSize.width,
				height: popup.offsetHeight || prevSize.height,
			},
			syncPositioner: true,
		};
	}

	$effect(() => {
		if (!open) {
			untrack(() => {
				stickIfOpenTimeout.clear();
				mutationFrame.cancel();
				resizeFrame.cancel();
				sizeFrame.cancel();
				cancelAutoSizeReset(true);
				skipAutoSizeSync = false;
				pointerType = '';
			});
		}
	});

	$effect(() => {
		if (!root.mounted) {
			prevSize = DEFAULT_SIZE;
		}
	});

	useIsoLayoutEffect(
		() => {
			const popup = popupElement;
			if (!popup || typeof ResizeObserver !== 'function') {
				return undefined;
			}

			const resizeObserver = new ResizeObserver(() => {
				prevSize = {
					width: popup.offsetWidth,
					height: popup.offsetHeight,
				};
			});

			resizeObserver.observe(popup);

			return () => {
				resizeObserver.disconnect();
			};
		},
		() => [popupElement],
	);

	useIsoLayoutEffect(
		() => {
			if (!open || !isActiveItem || !popupElement || !positionerElement) {
				return undefined;
			}

			const popup = popupElement;
			const positioner = positionerElement;
			const win = ownerWindow(positioner);
			function handleResize() {
				resizeFrame.cancel();
				resizeFrame.request(() => syncCurrentSize(popup, positioner));
			}

			const unsubscribe = addEventListener(win, 'resize', handleResize);

			return () => {
				resizeFrame.cancel();
				unsubscribe();
			};
		},
		() => [open, isActiveItem, popupElement, positionerElement],
	);

	useIsoLayoutEffect(
		() => {
			const observedElement = root.currentContentRef.current;
			const popup = popupElement;
			const positioner = positionerElement;
			const status = transitionStatus;

			if (
				!observedElement ||
				!popup ||
				!positioner ||
				!isActiveItem ||
				typeof MutationObserver !== 'function'
			) {
				return undefined;
			}

			const mutationObserver = new MutationObserver(() => {
				if (
					status === 'starting' ||
					popup.hasAttribute(TransitionStatusDataAttributes.startingStyle)
				) {
					syncCurrentSize(popup, positioner);
					return;
				}

				const { size, syncPositioner } = getMutationBaseline(popup);

				if (syncPositioner) {
					handleInterruptedMutationResize(popup, positioner, size.width, size.height);
					return;
				}

				handleValueChange(popup, positioner, size.width, size.height);
			});

			mutationObserver.observe(observedElement, {
				childList: true,
				subtree: true,
				characterData: true,
				// `keepMounted` submenu switches update dimensions by toggling hidden
				// content rather than inserting or removing content nodes.
				attributes: true,
				attributeFilter: ['hidden'],
			});

			return () => {
				mutationObserver.disconnect();
			};
		},
		// Svelte: the observed element is a dep (see `currentContentRef` in the root).
		() => [
			root.currentContentRef.current,
			popupElement,
			positionerElement,
			isActiveItem,
			transitionStatus,
		],
	);

	useIsoLayoutEffect(
		() => {
			if (isActiveItemRef.current && open && popupElement && positionerElement) {
				if (skipAutoSizeSync) {
					skipAutoSizeSync = false;
					return undefined;
				}

				const { width, height } = getCssDimensions(popupElement);
				handleValueChange(popupElement, positionerElement, width, height);
			}
			return undefined;
		},
		() => [root.currentContentRef, open, popupElement, positionerElement, transitionStatus],
	);

	function handleOpenChange(
		nextOpen: boolean,
		eventDetails: Omit<NavigationMenuRootChangeEventDetails, 'preventUnmountOnClose'>,
	) {
		const isHover = eventDetails.reason === REASONS.triggerHover;

		if (!interactionsEnabled) {
			return;
		}

		if (pointerType === 'touch' && isHover) {
			return;
		}

		if (!nextOpen && value !== itemValue) {
			return;
		}

		function changeState() {
			if (isHover) {
				// Only allow "patient" clicks to close the popup if it's open.
				// If they clicked within 500ms of the popup opening, keep it open.
				stickIfOpen = true;
				stickIfOpenTimeout.clear();
				stickIfOpenTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
					stickIfOpen = false;
				});
			}

			if (nextOpen) {
				root.setValue(itemValue, eventDetails);
			} else {
				root.setValue(null, eventDetails);
				pointerType = '';
			}
		}

		if (isHover) {
			flushSync(changeState);
		} else {
			changeState();
		}
	}

	const context = useFloatingRootContext(
		() => ({
			open,
			onOpenChange: handleOpenChange as (open: boolean, eventDetails: any) => void,
			elements: {
				reference: triggerElement,
				floating: hoverFloatingElement,
			},
		}),
		uid,
	);

	const hoverInteractionState = useHoverInteractionSharedState(context);
	const shouldBlockSafePolygonPointerEvents = $derived(pointerType !== 'touch');

	$effect(() => {
		const isOpen = open;
		untrack(() => {
			if (!isOpen) {
				context.context.dataRef.current.openEvent = undefined;
				hoverInteractionState.pointerType = undefined;
				hoverInteractionState.interactedInside = false;
				hoverInteractionState.restTimeoutPending = false;
				hoverInteractionState.openChangeTimeout.clear();
				hoverInteractionState.restTimeout.clear();
			}
		});

		return () => {
			clearSafePolygonPointerEventsMutation(hoverInteractionState);
		};
	});

	function getInlineHandleCloseContext() {
		const floating = untrack(() => hoverFloatingElement);
		if (!nested || untrack(() => positionerElement) || !triggerElementRef.current || !floating) {
			return null;
		}

		return getHandleCloseContext(triggerElementRef.current, floating, getNodeId());
	}

	function getScope() {
		if (nested && untrack(() => positionerElement)) {
			return null;
		}

		return closest(triggerElementRef.current, 'ul');
	}

	const handleClose = $derived(
		safePolygon({
			blockPointerEvents: shouldBlockSafePolygonPointerEvents,
			getScope,
		}),
	);

	const hoverProps = useHoverReferenceInteraction(context, () => ({
		enabled: hoverInteractionsEnabled,
		move: false,
		handleClose,
		restMs: root.mounted && positionerElement ? 0 : root.delay,
		delay: { close: root.closeDelay },
		triggerElementRef,
		getHandleCloseContext: getInlineHandleCloseContext,
	}));

	const clickProps = $derived({
		enabled: interactionsEnabled,
		stickIfOpen,
		toggle: isActiveItem,
	});
	// PORT: React's `useClick` handler sees the props of the render before the click, while this
	// trigger's own click handler (which runs first) already made the item active. Keep the props
	// as they were when the click started, so a click on an inactive trigger switches to it
	// instead of toggling it closed.
	let clickPropsAtEventStart: typeof clickProps | null = null;
	const click = useClick(context, () => clickPropsAtEventStart ?? clickProps);

	function captureClickProps() {
		clickPropsAtEventStart = clickProps;
		setTimeout(() => {
			clickPropsAtEventStart = null;
		});
	}

	useIsoLayoutEffect(
		() => {
			if (isActiveItem) {
				root.setFloatingRootContext(context);
				root.prevTriggerElementRef.current = triggerElement;
			}
		},
		() => [isActiveItem, triggerElement],
	);

	function handleActivation(event: MouseEvent | KeyboardEvent) {
		flushSync(() => {
			const currentTarget = event.currentTarget as HTMLElement;
			const prevTriggerRect = root.prevTriggerElementRef.current?.getBoundingClientRect();

			if (root.mounted && prevTriggerRect && triggerElement) {
				const nextTriggerRect = triggerElement.getBoundingClientRect();
				const isMovingRight = nextTriggerRect.left > prevTriggerRect.left;
				const isMovingDown = nextTriggerRect.top > prevTriggerRect.top;

				if (root.orientation === 'horizontal' && nextTriggerRect.left !== prevTriggerRect.left) {
					root.setActivationDirection(isMovingRight ? 'right' : 'left');
				} else if (root.orientation === 'vertical' && nextTriggerRect.top !== prevTriggerRect.top) {
					root.setActivationDirection(isMovingDown ? 'down' : 'up');
				}
			}

			// Reset the `openEvent` to `undefined` when the active item changes so that a
			// `click` -> `hover` on new trigger -> `hover` back to old trigger doesn't unexpectedly
			// cause the popup to remain stuck open when leaving the old trigger.
			if (event.type !== 'click' && value != null) {
				context.context.dataRef.current.openEvent = undefined;
			}

			if (pointerType === 'touch' && event.type !== 'click') {
				return;
			}

			// Keyboard open events reach this activation path after `onKeyDown` has already set
			// the value with the `listNavigation` reason.
			if (value != null && event.type !== 'keydown') {
				root.setValue(
					itemValue,
					createChangeEventDetails(
						event.type === 'mouseenter' ? REASONS.triggerHover : REASONS.triggerPress,
						event,
					),
				);
			}

			const floating = hoverFloatingElement;
			if (
				event.type === 'mouseenter' &&
				shouldBlockSafePolygonPointerEvents &&
				(!nested || !positionerElement) &&
				floating
			) {
				const applyPointerEventsMutation = () => {
					const scopeElement = getScope() ?? currentTarget.ownerDocument.body;

					applySafePolygonPointerEventsMutation(hoverInteractionState, {
						scopeElement,
						referenceElement: currentTarget,
						floatingElement: floating,
					});
				};

				if (value != null && value !== itemValue) {
					queueMicrotask(applyPointerEventsMutation);
				} else {
					applyPointerEventsMutation();
				}
			}
		});
	}

	function handleOpenEvent(event: MouseEvent | KeyboardEvent) {
		if (disabled) {
			return;
		}

		if (!popupElement || !positionerElement) {
			handleActivation(event);
			return;
		}

		const popup = popupElement;
		const positioner = positionerElement;
		const { width, height } = getCssDimensions(popup);
		const shouldSkipAutoSizeSync =
			value != null && value !== itemValue && (event.type === 'click' || pointerType !== 'touch');

		handleActivation(event);

		if (shouldSkipAutoSizeSync) {
			skipAutoSizeSync = true;
		}

		handleValueChange(popup, positioner, width, height);
	}

	const triggerState: NavigationMenuTriggerState = $derived({
		open: isActiveItem,
		disabled,
	});

	function handleSetPointerType(event: PointerEvent) {
		pointerType = event.pointerType as typeof pointerType;
	}

	function handleTriggerPointerDown(event: PointerEvent) {
		handleSetPointerType(event);
		clearSafePolygonPointerEventsMutation(hoverInteractionState);
	}

	const defaultProps = $derived({
		tabindex: 0,
		onmouseenter: handleOpenEvent,
		onclick: handleOpenEvent,
		onclickcapture: captureClickProps,
		onpointerenter: handleSetPointerType,
		onpointerdown: handleTriggerPointerDown,
		'aria-expanded': isActiveItem,
		'aria-controls': isActiveItem ? popupElement?.id : undefined,
		[NAVIGATION_MENU_TRIGGER_IDENTIFIER as string]: '',
		onfocus() {
			if (!isActiveItem) {
				return;
			}
			root.setViewportInert(false);
		},
		onmouseleave() {
			if (value == null) {
				clearSafePolygonPointerEventsMutation(hoverInteractionState);
			}
		},
		onkeydown(event: KeyboardEvent) {
			// For nested (submenu) triggers, don't intercept arrow keys that are used for
			// navigation in the parent content. The arrow keys should be handled by the
			// parent's CompositeRoot for navigating between items.
			if (nested) {
				return;
			}

			const verticalOpenKey = direction() === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
			const openHorizontal = root.orientation === 'horizontal' && event.key === 'ArrowDown';
			const openVertical = root.orientation === 'vertical' && event.key === verticalOpenKey;

			if (openHorizontal || openVertical) {
				root.setValue(itemValue, createChangeEventDetails(REASONS.listNavigation, event));
				handleOpenEvent(event);
				stopEvent(event);
			}
		},
		onblur(event: FocusEvent) {
			const popup = popupElement;
			if (
				positionerElement &&
				popup &&
				isOutsideMenuEvent(
					{
						currentTarget: event.currentTarget as HTMLElement,
						relatedTarget: event.relatedTarget as HTMLElement | null,
					},
					{ popupElement: popup, rootRef: root.rootRef, tree, nodeId: getNodeId() },
				)
			) {
				root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
			}
		},
	});

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		focusableWhenDisabled: true,
		native: nativeButton,
	}));

	const referenceProps = $derived(mergeProps(click.reference, hoverProps()));
</script>

<CompositeItem
	tag="button"
	{render}
	class={className}
	{style}
	state={triggerState}
	bind:ref
	stateAttributesMapping={pressableTriggerOpenStateMapping}
	refs={[handleTriggerElement, buttonRef]}
	props={[
		referenceProps,
		getDismissProps()?.reference || EMPTY_ARRAY,
		defaultProps,
		elementProps,
		getButtonProps,
	]}
	{children}
/>
{#if isActiveItem}
	<FocusGuard
		refs={[root.beforeOutsideRef]}
		onfocus={(event) => {
			const referenceElement = hoverFloatingElement;
			if (referenceElement && isOutsideEvent(event, referenceElement)) {
				root.beforeInsideRef.current?.focus();
			} else {
				const prevTabbable = getPreviousTabbable(triggerElement);
				prevTabbable?.focus();
			}
		}}
	/>
	<span aria-owns={viewportElement?.id} style={styleToString(ownerVisuallyHidden)}></span>
	<FocusGuard
		refs={[root.afterOutsideRef]}
		onfocus={(event) => {
			const referenceElement = hoverFloatingElement;
			if (referenceElement && isOutsideEvent(event, referenceElement)) {
				flushSync(() => {
					root.setViewportInert(false);
				});
				const elementToFocus = root.afterInsideRef.current || triggerElement;
				elementToFocus?.focus();
			} else {
				let nextTabbable = getNextTabbable(triggerElement);

				if (
					nested &&
					!positionerElement &&
					referenceElement &&
					nextTabbable &&
					contains(referenceElement, nextTabbable)
				) {
					nextTabbable = getTabbableNearElement(root.afterInsideRef.current, 1);
				}

				nextTabbable?.focus();

				if ((!nested || positionerElement) && !contains(root.rootRef.current, nextTabbable)) {
					root.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
				}
			}
		}}
	/>
{/if}
