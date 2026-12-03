<!-- Ported from mui/base-ui packages/react/src/tabs/indicator/TabsIndicator.tsx @ v1.9.0 -->
<script lang="ts" module>
	import { getParentNode, isHTMLElement, isLastTraversableNode } from '@floating-ui/utils/dom';
	import { ownerWindow } from '../base/utils/owner.js';
	import { getElementTransform } from '../base/react/utils/getElementTransform.js';

	// `offsetLeft`/`offsetTop` are rounded to whole pixels and the error can compound
	// across the offset parent chain.
	const MAX_LAYOUT_ROUNDING_ERROR = 2;

	function getLayoutOffset(element: HTMLElement, ancestor: HTMLElement) {
		const elementOffset = getCumulativeOffset(element);
		const ancestorOffset = getCumulativeOffset(ancestor);

		let left = elementOffset.left - ancestorOffset.left - ancestor.clientLeft;
		let top = elementOffset.top - ancestorOffset.top - ancestor.clientTop;

		// `offsetLeft`/`offsetTop` describe layout, and scrolling doesn't change layout: a scroll
		// container between the tab and the list moves the tab on screen while its layout slot stays
		// put. Subtract that scroll so this offset remains comparable with the rect-based one below —
		// otherwise the difference reads as transform distortion, the rect offset is rejected, and the
		// indicator is left behind by the full scroll amount. The list's own scroll is deliberately
		// excluded: the indicator sits inside it and scrolls along with the tab.
		//
		// `getParentNode` crosses shadow boundaries (and slots), so a tab inside a shadow root still
		// reaches the scroll containers between it and the list.
		let node: Node | null = getParentNode(element);
		while (isHTMLElement(node) && node !== ancestor && !isLastTraversableNode(node)) {
			left -= node.scrollLeft;
			top -= node.scrollTop;
			node = getParentNode(node);
		}

		return { left, top };
	}

	function getCumulativeOffset(element: HTMLElement) {
		let left = 0;
		let top = 0;
		let currentElement: HTMLElement | null = element;

		while (currentElement != null) {
			left += currentElement.offsetLeft;
			top += currentElement.offsetTop;

			const offsetParent = currentElement.offsetParent as HTMLElement | null;
			if (offsetParent != null) {
				left += offsetParent.clientLeft;
				top += offsetParent.clientTop;
			}

			currentElement = offsetParent;
		}

		return { left, top };
	}

	// Returns the active tab's own 2D translation, in CSS pixels: the translation component of
	// the computed `transform` matrix plus the `translate` longhand. CSS composes the two as
	// `translate → rotate → scale → transform`, so adding them is only exact when no rotation or
	// scale is in play. That is enough here: with either of those present the caller's agreement
	// check rejects the rect-based offset regardless of the translation, and the tab's layout
	// slot is used instead.
	function getActiveTabTranslation(element: HTMLElement) {
		const computedStyle = ownerWindow(element).getComputedStyle(element);
		const { x, y } = getElementTransform(element, computedStyle);
		let translateX = x;
		let translateY = y;

		// The `translate` longhand is a separate property and is not reflected in the
		// computed `transform` matrix that `getElementTransform` reads. `getComputedStyle`
		// resolves absolute and font-relative lengths to pixels but keeps percentages, which
		// resolve against the tab's border box.
		const { translate } = computedStyle;
		if (translate && translate !== 'none') {
			const parts = translate.split(' ');
			translateX += resolveTranslateLength(parts[0], element.offsetWidth);
			translateY += resolveTranslateLength(parts[1], element.offsetHeight);
		}

		return { x: translateX, y: translateY };
	}

	// Resolves a single `translate` longhand component to pixels. Percentages resolve against
	// the given border-box size; anything that isn't a plain number or percentage (e.g.
	// `calc(...)`) is treated as no translation, so the indicator falls back to the tab's
	// layout slot rather than guessing.
	function resolveTranslateLength(value: string | undefined, referenceSize: number): number {
		if (!value) {
			return 0;
		}
		const numeric = parseFloat(value);
		if (!Number.isFinite(numeric)) {
			return 0;
		}
		return value.endsWith('%') ? (numeric / 100) * referenceSize : numeric;
	}
</script>

<script lang="ts">
	import { getCssDimensions } from '../base/react/utils/getCssDimensions.js';
	import PrehydrationScript from '../base/react/internals/PrehydrationScript.svelte';
	import { script as prehydrationScript } from '../base/react/tabs/indicator/prehydrationScript.js';
	import { useTabsRootContext } from '../base/react/tabs/root/TabsRootContext.js';
	import { tabsStateAttributesMapping } from '../base/react/tabs/root/stateAttributesMapping.js';
	import { useTabsListContext } from '../base/react/tabs/list/TabsListContext.js';
	import * as TabsIndicatorCssVars from '../base/react/tabs/indicator/TabsIndicatorCssVars.js';
	import type { StateAttributesMapping } from '../internal/render.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { TabsIndicatorProps, TabsIndicatorState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<TabsIndicatorState> = {
		...tabsStateAttributesMapping,
		activeTabPosition: () => null,
		activeTabSize: () => null,
	};

	/**
	 * A visual indicator that can be styled to match the position of the currently active tab.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Tabs](https://base-ui.com/react/components/tabs)
	 */
	let {
		class: className,
		render,
		renderBeforeHydration = false,
		style: styleProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: TabsIndicatorProps = $props();

	const root = useTabsRootContext();

	const list = useTabsListContext();

	// Svelte port of `useForcedRerendering`: the measurement below reads this, so bumping it
	// measures again.
	let renderVersion = $state(0);

	$effect(() => {
		return list.registerIndicatorUpdateListener(() => {
			renderVersion += 1;
		});
	});

	// Svelte-only: in React, the state that moves a tab with a margin or transform usually
	// re-renders the indicator along with it, which measures again. Here nothing re-renders, and
	// the list's ResizeObserver misses changes that keep every size, so watch the list's `class`
	// and `style` attributes instead. The indicator's own attributes are left out: it writes its
	// position into its style.
	$effect(() => {
		const tabsListElement = list.tabsListElement;
		if (tabsListElement == null || typeof MutationObserver === 'undefined') {
			return undefined;
		}
		const observer = new MutationObserver((records) => {
			const indicator = ref;
			if (records.some((record) => indicator == null || !indicator.contains(record.target))) {
				renderVersion += 1;
			}
		});
		observer.observe(tabsListElement, {
			attributes: true,
			attributeFilter: ['class', 'style'],
			subtree: true,
		});
		return () => observer.disconnect();
	});

	const measurement = $derived.by(() => {
		void renderVersion;

		let left = 0;
		let right = 0;
		let top = 0;
		let bottom = 0;
		let width = 0;
		let height = 0;

		let isTabSelected = false;

		const value = root.value;
		const tabsListElement = list.tabsListElement;

		if (value != null && tabsListElement != null) {
			const activeTab = root.getTabElementBySelectedValue(value);

			if (activeTab != null) {
				isTabSelected = true;

				const { width: computedWidth, height: computedHeight } = getCssDimensions(activeTab);
				const { width: tabListWidth, height: tabListHeight } = getCssDimensions(tabsListElement);
				const tabRect = activeTab.getBoundingClientRect();
				const tabsListRect = tabsListElement.getBoundingClientRect();
				const scaleX = tabListWidth > 0 ? tabsListRect.width / tabListWidth : 1;
				const scaleY = tabListHeight > 0 ? tabsListRect.height / tabListHeight : 1;

				// Layout offsets are immune to transforms, but lose sub-pixel precision.
				const layoutOffset = getLayoutOffset(activeTab, tabsListElement);
				left = layoutOffset.left;
				top = layoutOffset.top;

				const rectLeft =
					(tabRect.left - tabsListRect.left) / scaleX +
					tabsListElement.scrollLeft -
					tabsListElement.clientLeft;
				const rectTop =
					(tabRect.top - tabsListRect.top) / scaleY +
					tabsListElement.scrollTop -
					tabsListElement.clientTop;

				// The rect-based offset is sub-pixel-precise but is derived from projected viewport
				// geometry: a rotation, skew, flip, perspective, or 3D transform on the tab or any
				// ancestor warps it beyond what the scale division can undo. When it agrees with the
				// layout offset (up to layout rounding), no distortion is in effect and the more
				// precise value is safe to use. A tab list scaled to zero divides by zero just above,
				// and the resulting `NaN`/`Infinity` fails this same check, leaving the layout offset
				// in place — so a degenerate scale needs no guard of its own.
				//
				// The active tab's own translation moves the rect but not the layout offset, so
				// strip it from the comparison. This lets the indicator follow tab-local animations
				// (e.g. `transform: translateX(12px)` on the selected tab) — the indicator is a
				// sibling of the tab and does not inherit its transform.
				const tabTranslation = getActiveTabTranslation(activeTab);
				if (
					Math.abs(rectLeft - tabTranslation.x - left) <= MAX_LAYOUT_ROUNDING_ERROR &&
					Math.abs(rectTop - tabTranslation.y - top) <= MAX_LAYOUT_ROUNDING_ERROR
				) {
					left = rectLeft;
					top = rectTop;
				}

				width = computedWidth;
				height = computedHeight;
				right = tabsListElement.scrollWidth - left - width;
				bottom = tabsListElement.scrollHeight - top - height;
			}
		}

		return { left, right, top, bottom, width, height, isTabSelected };
	});

	const indicatorState: TabsIndicatorState = $derived.by(() => {
		const { left, right, top, bottom, width, height, isTabSelected } = measurement;
		return {
			orientation: root.orientation,
			activeTabPosition: isTabSelected ? { left, right, top, bottom } : null,
			activeTabSize: isTabSelected ? { width, height } : null,
			tabActivationDirection: root.tabActivationDirection,
		};
	});

	const indicatorStyle = $derived.by(() => {
		const { left, right, top, bottom, width, height, isTabSelected } = measurement;
		if (!isTabSelected) {
			return undefined;
		}
		return {
			[TabsIndicatorCssVars.activeTabLeft]: `${left}px`,
			[TabsIndicatorCssVars.activeTabRight]: `${right}px`,
			[TabsIndicatorCssVars.activeTabTop]: `${top}px`,
			[TabsIndicatorCssVars.activeTabBottom]: `${bottom}px`,
			[TabsIndicatorCssVars.activeTabWidth]: `${width}px`,
			[TabsIndicatorCssVars.activeTabHeight]: `${height}px`,
		};
	});

	const displayIndicator = $derived(
		measurement.isTabSelected && measurement.width > 0 && measurement.height > 0,
	);
</script>

{#if root.value != null}
	<RenderElement
		tag="span"
		{render}
		class={className}
		style={styleProp}
		state={indicatorState}
		bind:ref
		{stateAttributesMapping}
		props={mergeProps(
			{
				role: 'presentation',
				style: indicatorStyle,
				hidden: !displayIndicator, // do not display the indicator before the layout is settled
			},
			elementProps,
		)}
		{children}
	/>
	{#if renderBeforeHydration}
		<PrehydrationScript script={prehydrationScript} />
	{/if}
{/if}
