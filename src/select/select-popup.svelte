<!-- Ported from mui/base-ui packages/react/src/select/popup/SelectPopup.tsx @ v1.9.0 -->
<script lang="ts" module>
	import { rectToClientRect } from '@floating-ui/utils';
	import type { ClientRectObject } from '@floating-ui/utils';
	import { platform as floatingPlatform } from '@floating-ui/dom';
	import { getMaxScrollOffset } from '../base/react/utils/scrollEdges.js';

	function getMaxPopupHeight(popupStyles: CSSStyleDeclaration) {
		const maxHeightStyle = popupStyles.maxHeight;
		return maxHeightStyle.endsWith('px') ? parseFloat(maxHeightStyle) || Infinity : Infinity;
	}

	function getMaxScrollTop(scroller: HTMLElement) {
		return getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
	}

	function getScale(element: HTMLElement) {
		// The platform API is async-capable, but the DOM platform returns a plain scale object.
		return floatingPlatform.getScale(element) as unknown as { x: number; y: number };
	}

	function normalizeSize(size: number, axis: 'x' | 'y', scale: { x: number; y: number }) {
		return size / scale[axis];
	}

	function normalizeRect(
		rect: DOMRect | DOMRectReadOnly,
		scale: { x: number; y: number },
	): ClientRectObject {
		return rectToClientRect({
			x: normalizeSize(rect.x, 'x', scale),
			y: normalizeSize(rect.y, 'y', scale),
			width: normalizeSize(rect.width, 'x', scale),
			height: normalizeSize(rect.height, 'y', scale),
		});
	}

	const TRANSFORM_STYLE_RESETS = [
		['transform', 'none'],
		['scale', '1'],
		['translate', '0 0'],
	] as const;

	type TransformStyleProperty = (typeof TRANSFORM_STYLE_RESETS)[number][0];

	function unsetTransformStyles(popupElement: HTMLElement) {
		const { style } = popupElement;
		const originalStyles = {} as Record<TransformStyleProperty, string>;

		for (const [property, value] of TRANSFORM_STYLE_RESETS) {
			originalStyles[property] = style.getPropertyValue(property);
			style.setProperty(property, value, 'important');
		}

		return () => {
			for (const [property] of TRANSFORM_STYLE_RESETS) {
				const originalValue = originalStyles[property];
				if (originalValue) {
					style.setProperty(property, originalValue);
				} else {
					style.removeProperty(property);
				}
			}
		};
	}
</script>

<script lang="ts">
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { platform } from '../base/utils/platform/index.js';
	import { ownerDocument, ownerWindow } from '../base/utils/owner.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useAnimationFrame } from '../base/utils/useAnimationFrame.js';
	import { clamp } from '../base/utils/clamp.js';
	import FloatingFocusManager from '../base/react/floating-ui-react/components/FloatingFocusManager.svelte';
	import {
		useSelectFloatingContext,
		useSelectRootContext,
	} from '../base/react/select/root/SelectRootContext.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useSelectPositionerContext } from '../base/react/select/positioner/SelectPositionerContext.js';
	import { styleDisableScrollbar } from '../base/react/utils/styles.js';
	import DisableScrollbarStyle from '../base/react/utils/DisableScrollbarStyle.svelte';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { clearStyles, LIST_FUNCTIONAL_STYLES } from '../base/react/select/popup/utils.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useToolbarRootContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';
	import { COMPOSITE_KEYS } from '../base/react/internals/composite/composite.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import { SCROLL_EDGE_TOLERANCE_PX } from '../base/react/utils/scrollEdges.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import * as SelectPositionerCssVars from '../base/react/select/positioner/SelectPositionerCssVars.js';
	import { useNonce } from '../csp-provider/use-nonce.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectPopupProps, SelectPopupState } from './types.js';

	/**
	 * A container for the select list.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		finalFocus,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectPopupProps = $props();

	const store = useSelectRootContext();
	const multiple = $derived(store.useState('multiple'));
	const readOnly = $derived(store.useState('readOnly'));
	const highlightItemOnHover = $derived(store.useState('highlightItemOnHover'));
	const floatingRootContext = useSelectFloatingContext();
	const positioner = useSelectPositionerContext();
	const insideToolbar = useToolbarRootContext(true) != null;
	const direction = useDirection();

	// PENDING(csp-provider): Base UI reads `nonce` and `disableStyleElements` from its CSP context.
	// The snapshot CSPProvider only carries `nonce`.
	const nonce = useNonce();

	const id = $derived(store.useState('id'));
	const open = $derived(store.useState('open'));
	const openMethod = $derived(store.useState('openMethod'));
	const mounted = $derived(store.useState('mounted'));
	const popupProps = $derived(store.useState('popupProps'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const triggerElement = $derived(store.useState('triggerElement'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const listElement = $derived(store.useState('listElement'));
	let reachedMaxHeight = false;
	let initialPlaced = false;
	let originalPositionerStyles: Record<string, string> = {};

	const scrollArrowFrame = useAnimationFrame();

	function handleScroll(scroller: HTMLDivElement) {
		const positionerEl = store.state.positionerElement;
		if (!positionerEl || !store.context.popupRef.current || !initialPlaced) {
			return;
		}

		const isTopPositioned = positionerEl.style.top === '0px';
		const isBottomPositioned = positionerEl.style.bottom === '0px';

		if (
			reachedMaxHeight ||
			!positioner.alignItemWithTriggerActive ||
			(!isTopPositioned && !isBottomPositioned)
		) {
			store.context.handleScrollArrowVisibility(scroller);
			return;
		}

		const scale = getScale(positionerEl);
		const currentHeight = normalizeSize(positionerEl.getBoundingClientRect().height, 'y', scale);
		const doc = ownerDocument(positionerEl);
		const win = ownerWindow(positionerEl);
		const positionerStyles = win.getComputedStyle(positionerEl);
		const marginTop = parseFloat(positionerStyles.marginTop);
		const marginBottom = parseFloat(positionerStyles.marginBottom);
		const maxPopupHeight = getMaxPopupHeight(win.getComputedStyle(store.context.popupRef.current));
		const maxAvailableHeight = Math.min(
			doc.documentElement.clientHeight - marginTop - marginBottom,
			maxPopupHeight,
		);

		const scrollTop = scroller.scrollTop;
		const maxScrollTop = getMaxScrollTop(scroller);

		// `Infinity` requests a scroll to the recomputed maximum offset.
		let nextScrollTop: number | null = null;

		const setHeight = (height: number) => {
			positionerEl.style.height = `${height}px`;
		};

		const diff = isTopPositioned ? maxScrollTop - scrollTop : scrollTop;
		const nextHeight = Math.min(currentHeight + diff, maxAvailableHeight);

		if (diff <= SCROLL_EDGE_TOLERANCE_PX) {
			const heightDelta = clamp(diff, 0, maxAvailableHeight - currentHeight);
			if (heightDelta > 0) {
				// Consume the remaining scroll in height.
				setHeight(currentHeight + heightDelta);
			}
			scroller.scrollTop = isTopPositioned ? maxScrollTop : 0;
			if (maxAvailableHeight - (currentHeight + heightDelta) <= SCROLL_EDGE_TOLERANCE_PX) {
				reachedMaxHeight = true;
			}
			store.context.handleScrollArrowVisibility(scroller);
			return;
		}

		if (maxAvailableHeight - nextHeight > SCROLL_EDGE_TOLERANCE_PX) {
			nextScrollTop = isTopPositioned ? Infinity : 0;
		} else if (isBottomPositioned && scrollTop < maxScrollTop) {
			const overshoot = currentHeight + diff - maxAvailableHeight;
			nextScrollTop = scrollTop - (diff - overshoot);
		}

		const nextPositionerHeight = Math.ceil(nextHeight);

		if (nextPositionerHeight !== 0) {
			setHeight(nextPositionerHeight);
		}

		if (nextScrollTop != null) {
			// Recompute bounds after resizing (clientHeight likely changed).
			const target = clamp(nextScrollTop, 0, getMaxScrollTop(scroller));

			// Avoid adjustments that re-trigger scroll events forever.
			if (Math.abs(scroller.scrollTop - target) > SCROLL_EDGE_TOLERANCE_PX) {
				scroller.scrollTop = target;
			}
		}

		if (nextPositionerHeight >= maxAvailableHeight - SCROLL_EDGE_TOLERANCE_PX) {
			reachedMaxHeight = true;
		}

		store.context.handleScrollArrowVisibility(scroller);
	}

	// `useImperativeHandle(store.context.scrollHandlerRef, () => handleScroll)`
	store.context.scrollHandlerRef.current = handleScroll;
	$effect(() => () => {
		if (store.context.scrollHandlerRef.current === handleScroll) {
			store.context.scrollHandlerRef.current = null;
		}
	});

	useOpenChangeComplete(() => ({
		open,
		ref: store.context.popupRef,
		onComplete() {
			if (open) {
				store.context.onOpenChangeComplete(true);
			}
		},
	}));

	const popupState: SelectPopupState = $derived({
		open,
		transitionStatus,
		side: positioner.side,
		align: positioner.align,
	});

	useIsoLayoutEffect(
		() => {
			if (
				!positionerElement ||
				!store.context.popupRef.current ||
				Object.keys(originalPositionerStyles).length
			) {
				return;
			}

			originalPositionerStyles = {
				top: positionerElement.style.top || '0',
				left: positionerElement.style.left || '0',
				right: positionerElement.style.right,
				height: positionerElement.style.height,
				bottom: positionerElement.style.bottom,
				minHeight: positionerElement.style.minHeight,
				maxHeight: positionerElement.style.maxHeight,
				marginTop: positionerElement.style.marginTop,
				marginBottom: positionerElement.style.marginBottom,
			};
		},
		() => [store, positionerElement],
	);

	useIsoLayoutEffect(
		() => {
			if (open || positioner.alignItemWithTriggerActive) {
				return;
			}

			initialPlaced = false;
			reachedMaxHeight = false;
			clearStyles(positionerElement, originalPositionerStyles);
		},
		() => [open, positioner.alignItemWithTriggerActive, positionerElement],
	);

	useIsoLayoutEffect(
		() => {
			const popupElement = store.context.popupRef.current;
			const alignItemWithTriggerActive = positioner.alignItemWithTriggerActive;

			// Wait for Floating UI's first positioning pass before reading DOM geometry.
			// We replace the final coordinates for aligned selects, but still need middleware
			// like `size()` to set CSS variables such as `--anchor-width`.
			if (
				!open ||
				!triggerElement ||
				!positionerElement ||
				!popupElement ||
				(alignItemWithTriggerActive && !positioner.isPositioned) ||
				store.state.transitionStatus === 'ending'
			) {
				return;
			}

			initialPlaced = true;
			popupElement.style.removeProperty(SelectPositionerCssVars.transformOrigin);

			if (!alignItemWithTriggerActive) {
				// The wrapper supplies the scroller: the list owns scrolling once it has mounted, and
				// this effect re-runs (cancelling the stale frame) when that happens.
				scrollArrowFrame.request(() =>
					store.context.handleScrollArrowVisibility(listElement || popupElement),
				);
				return;
			}

			// Ensure we remove any transforms that can affect the location of the popup
			// and therefore the calculations.
			const restoreTransformStyles = unsetTransformStyles(popupElement);

			try {
				let textElement = store.context.selectedItemTextRef.current;

				if (!textElement?.isConnected) {
					const hasSelectedValue = store.select('hasSelectedValue');
					textElement =
						!hasSelectedValue && store.context.firstItemTextRef.current?.isConnected
							? store.context.firstItemTextRef.current
							: null;
				}

				const valueElement = store.context.valueRef.current;

				const win = ownerWindow(positionerElement);
				const positionerStyles = win.getComputedStyle(positionerElement);
				const popupStyles = win.getComputedStyle(popupElement);

				const doc = ownerDocument(triggerElement);
				const scale = getScale(triggerElement);
				const triggerRect = normalizeRect(triggerElement.getBoundingClientRect(), scale);

				const positionerRect = normalizeRect(positionerElement.getBoundingClientRect(), scale);
				const triggerHeight = triggerRect.height;
				const scroller = listElement || popupElement;
				const scrollHeight = scroller.scrollHeight;

				const borderBottom = parseFloat(popupStyles.borderBottomWidth);
				// The `|| N` fallbacks cover an unset/`auto` value (parses to `NaN`). Note a literal `0`
				// also resolves to the fallback, so an explicit `margin: 0` or `min-height: 0` still takes
				// the default below.
				const marginTop = parseFloat(positionerStyles.marginTop) || 10;
				const marginBottom = parseFloat(positionerStyles.marginBottom) || 10;
				const minHeight = parseFloat(positionerStyles.minHeight) || 100;
				const maxPopupHeight = getMaxPopupHeight(popupStyles);

				const paddingLeft = 5;
				const paddingRight = 5;
				const triggerCollisionThreshold = 20;

				const viewportHeight = doc.documentElement.clientHeight - marginTop - marginBottom;
				const viewportWidth = doc.documentElement.clientWidth;
				const availableSpaceBeneathTrigger = viewportHeight - triggerRect.bottom + triggerHeight;

				let textRect: ClientRectObject | undefined;
				let alignedLeft =
					direction() === 'rtl' ? triggerRect.right - positionerRect.width : triggerRect.left;
				let offsetY = 0;

				if (textElement && valueElement) {
					const valueRect = normalizeRect(valueElement.getBoundingClientRect(), scale);
					textRect = normalizeRect(textElement.getBoundingClientRect(), scale);

					alignedLeft =
						positionerRect.left +
						(direction() === 'rtl'
							? valueRect.right - textRect.right
							: valueRect.left - textRect.left);
					const valueCenterFromTriggerTop = valueRect.top - triggerRect.top + valueRect.height / 2;
					const textCenterFromPositionerTop =
						textRect.top - positionerRect.top + textRect.height / 2;

					offsetY = textCenterFromPositionerTop - valueCenterFromTriggerTop;
				}

				const idealHeight = availableSpaceBeneathTrigger + offsetY + marginBottom + borderBottom;
				let height = Math.min(viewportHeight, idealHeight);
				const maxHeight = viewportHeight - marginTop - marginBottom;
				const scrollTop = idealHeight - height;

				const maxRight = viewportWidth - paddingRight;

				positionerElement.style.left = `${clamp(
					alignedLeft,
					paddingLeft,
					maxRight - positionerRect.width,
				)}px`;
				positionerElement.style.height = `${height}px`;
				// `none` (not the invalid `auto`) so the explicit height governs in align mode and isn't
				// clamped by a `max-height` from user CSS.
				positionerElement.style.maxHeight = 'none';
				positionerElement.style.marginTop = `${marginTop}px`;
				positionerElement.style.marginBottom = `${marginBottom}px`;
				popupElement.style.height = '100%';

				const maxScrollTop = getMaxScrollTop(scroller);
				const isTopPositioned = scrollTop >= maxScrollTop - SCROLL_EDGE_TOLERANCE_PX;

				if (isTopPositioned) {
					height = Math.min(viewportHeight, positionerRect.height) - (scrollTop - maxScrollTop);
				}

				// When the trigger is too close to the top or bottom of the viewport, or the minHeight is
				// reached, we fallback to aligning the popup to the trigger as the UX is poor otherwise.
				const fallbackToAlignPopupToTrigger =
					triggerRect.top < triggerCollisionThreshold ||
					triggerRect.bottom > viewportHeight - triggerCollisionThreshold ||
					Math.ceil(height) + SCROLL_EDGE_TOLERANCE_PX < Math.min(scrollHeight, minHeight);

				// Safari doesn't position the popup correctly when pinch-zoomed.
				const isPinchZoomed = (win.visualViewport?.scale ?? 1) !== 1 && platform.engine.webkit;

				if (fallbackToAlignPopupToTrigger || isPinchZoomed) {
					clearStyles(positionerElement, originalPositionerStyles);
					positioner.setControlledAlignItemWithTrigger(false);
					return;
				}

				const initialHeight = Math.max(minHeight, height);

				if (isTopPositioned) {
					const topOffset = Math.max(0, viewportHeight - idealHeight);
					positionerElement.style.top = positionerRect.height >= maxHeight ? '0' : `${topOffset}px`;
					positionerElement.style.height = `${height}px`;
					scroller.scrollTop = getMaxScrollTop(scroller);
				} else {
					positionerElement.style.bottom = '0';
					scroller.scrollTop = scrollTop;
				}

				if (textRect) {
					const popupTop = positionerRect.top;
					const popupHeight = positionerRect.height;
					const textCenterY = textRect.top + textRect.height / 2;

					const clampedY = clamp(
						popupHeight > 0 ? ((textCenterY - popupTop) / popupHeight) * 100 : 50,
						0,
						100,
					);

					popupElement.style.setProperty(
						SelectPositionerCssVars.transformOrigin,
						`50% ${clampedY}%`,
					);
				}

				if (initialHeight === viewportHeight || height >= maxPopupHeight) {
					reachedMaxHeight = true;
				}

				store.context.handleScrollArrowVisibility(scroller);

				if (
					highlightItemOnHover &&
					store.state.selectedIndex === null &&
					store.state.activeIndex === null &&
					store.context.listRef.current[0] != null
				) {
					store.set('activeIndex', 0);
				}
			} finally {
				restoreTransformStyles();
			}
		},
		() => [
			store,
			open,
			positionerElement,
			triggerElement,
			positioner.alignItemWithTriggerActive,
			scrollArrowFrame,
			listElement,
			highlightItemOnHover,
			direction(),
			positioner.isPositioned,
		],
	);

	$effect(() => {
		if (!positioner.alignItemWithTriggerActive || !positionerElement || !open) {
			return undefined;
		}

		const win = ownerWindow(positionerElement);

		function handleResize(event: UIEvent) {
			store.context.setOpen(false, createChangeEventDetails(REASONS.windowResize, event));
		}

		return addEventListener(win, 'resize', handleResize);
	});

	let destroyed = false;
	$effect(() => () => {
		destroyed = true;
	});

	const defaultProps = $derived({
		...(listElement
			? {
					role: 'presentation',
				}
			: {
					role: 'listbox',
					'aria-multiselectable': multiple || undefined,
					'aria-readonly': readOnly || undefined,
					id: `${id}-list`,
				}),
		onkeydown(event: KeyboardEvent) {
			if (insideToolbar && COMPOSITE_KEYS.has(event.key)) {
				event.stopPropagation();
			}
		},
		onscroll(event: Event) {
			// Svelte: a scroll event can arrive after the popup is destroyed, when its deriveds are
			// inert and reading them warns. React has detached the handler by then.
			if (destroyed || listElement) {
				return;
			}
			handleScroll(event.currentTarget as HTMLDivElement);
		},
		...(positioner.alignItemWithTriggerActive && {
			style: listElement ? { height: '100%' } : LIST_FUNCTIONAL_STYLES,
		}),
		class:
			!listElement && positioner.alignItemWithTriggerActive
				? styleDisableScrollbar.className
				: undefined,
	});
</script>

<DisableScrollbarStyle {nonce} />
<FloatingFocusManager
	context={floatingRootContext}
	modal={false}
	disabled={!mounted}
	openInteractionType={openMethod}
	returnFocus={finalFocus}
	restoreFocus
>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={popupState}
		bind:ref
		refs={[store.context.popupRef]}
		stateAttributesMapping={popupTransitionStateMapping}
		props={mergeProps(
			popupProps,
			defaultProps,
			getDisabledMountTransitionStyles(transitionStatus),
			elementProps,
		)}
		{children}
	/>
</FloatingFocusManager>
