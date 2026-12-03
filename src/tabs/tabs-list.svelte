<!-- Ported from mui/base-ui packages/react/src/tabs/list/TabsList.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_ARRAY } from '../base/utils/empty.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import { tabsStateAttributesMapping } from '../base/react/tabs/root/stateAttributesMapping.js';
	import { useTabsRootContext } from '../base/react/tabs/root/TabsRootContext.js';
	import { setTabsListContext } from '../base/react/tabs/list/TabsListContext.js';
	import type { HTMLProps } from '../base/react/internals/types.js';
	import type { TabsListProps, TabsListState } from './types.js';

	/**
	 * Groups the individual tab buttons.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Tabs](https://base-ui.com/react/components/tabs)
	 */
	let {
		activateOnFocus = false,
		class: className,
		loopFocus = true,
		render,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TabsListProps = $props();

	const root = useTabsRootContext();

	let highlightedTabIndex = $state(0);
	let tabsListElement = $state<HTMLElement | null>(null);

	const indicatorUpdateListeners = new Set<() => void>();
	const tabResizeObserverElements = new Set<HTMLElement>();
	const resizeObserverRef: { current: ResizeObserver | null } = { current: null };

	useIsoLayoutEffect(
		() => {
			if (typeof ResizeObserver === 'undefined') {
				return undefined;
			}

			const resizeObserver = new ResizeObserver(() => {
				indicatorUpdateListeners.forEach((listener) => {
					listener();
				});
			});

			resizeObserverRef.current = resizeObserver;

			if (tabsListElement) {
				resizeObserver.observe(tabsListElement);
			}

			tabResizeObserverElements.forEach((element) => {
				resizeObserver.observe(element);
			});

			return () => {
				resizeObserver.disconnect();
				resizeObserverRef.current = null;
			};
		},
		() => [tabsListElement],
	);

	function registerIndicatorUpdateListener(listener: () => void) {
		indicatorUpdateListeners.add(listener);
		return () => {
			indicatorUpdateListeners.delete(listener);
		};
	}

	function registerTabResizeObserverElement(element: HTMLElement) {
		tabResizeObserverElements.add(element);
		resizeObserverRef.current?.observe(element);
		return () => {
			tabResizeObserverElements.delete(element);
			resizeObserverRef.current?.unobserve(element);
		};
	}

	function setTabsListElement(element: HTMLElement | null) {
		tabsListElement = element;
	}

	const listState: TabsListState = $derived({
		orientation: root.orientation,
		tabActivationDirection: root.tabActivationDirection,
	});

	const defaultProps: HTMLProps = $derived({
		'aria-orientation': root.orientation === 'vertical' ? 'vertical' : undefined,
		role: 'tablist',
	});

	setTabsListContext({
		get activateOnFocus() {
			return activateOnFocus;
		},
		registerIndicatorUpdateListener,
		registerTabResizeObserverElement,
		get tabsListElement() {
			return tabsListElement;
		},
	});

	function onHighlightedIndexChange(index: number) {
		highlightedTabIndex = index;
	}
</script>

<CompositeRoot
	{render}
	class={className}
	{style}
	state={listState}
	bind:ref
	refs={[setTabsListElement]}
	props={[defaultProps, elementProps]}
	stateAttributesMapping={tabsStateAttributesMapping}
	highlightedIndex={highlightedTabIndex}
	enableHomeAndEndKeys
	{loopFocus}
	orientation={root.orientation}
	{onHighlightedIndexChange}
	onMapChange={root.setTabMap}
	disabledIndices={EMPTY_ARRAY}
	{children}
/>
