<!-- Ported from mui/base-ui packages/react/src/tabs/tab/TabsTab.tsx @ v1.9.0 -->
<script lang="ts">
	import { ownerDocument } from '../base/utils/owner.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { ACTIVE_COMPOSITE_ITEM } from '../base/react/internals/composite/constants.js';
	import { useCompositeItem } from '../base/react/internals/composite/item/useCompositeItem.svelte.js';
	import { useCompositeRootContext } from '../base/react/internals/composite/root/CompositeRootContext.svelte.js';
	import { useTabsRootContext } from '../base/react/tabs/root/TabsRootContext.js';
	import { tabsStateAttributesMapping } from '../base/react/tabs/root/stateAttributesMapping.js';
	import { useTabsListContext } from '../base/react/tabs/list/TabsListContext.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { activeElement, contains } from '../base/react/floating-ui-react/utils.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		TabsTabActivationDirection,
		TabsTabMetadata,
		TabsTabProps,
		TabsTabState,
	} from './types.js';

	/**
	 * An individual interactive tab button that toggles the corresponding panel.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Tabs](https://base-ui.com/react/components/tabs)
	 */
	let {
		class: className,
		disabled = false,
		render,
		value,
		id: idProp,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TabsTabProps = $props();

	const uid = $props.id();

	const root = useTabsRootContext();

	const list = useTabsListContext();

	const composite = useCompositeRootContext();

	const generatedId = useBaseUiId(undefined, uid);
	const id = $derived(idProp ?? generatedId);

	const tabMetadata: TabsTabMetadata = $derived({ disabled, id, value });

	// hook is used instead of the CompositeItem component
	// because the index is needed for Tab internals
	const compositeItem = useCompositeItem<TabsTabMetadata>(() => ({
		metadata: tabMetadata,
	}));

	const active = $derived(value === root.value);

	const isNavigatingRef = { current: false };
	const unobserveTabElementRef: { current: (() => void) | null } = { current: null };

	// Registered from the ref callback rather than an effect so the observer
	// follows the rendered element when the `render` prop swaps the host element.
	function observeTabElement(element: HTMLElement | null) {
		unobserveTabElementRef.current?.();
		unobserveTabElementRef.current = element
			? list.registerTabResizeObserverElement(element)
			: null;
	}

	// Keep the highlighted item in sync with the currently active tab
	// when the value prop changes externally (controlled mode)
	useIsoLayoutEffect(
		() => {
			if (isNavigatingRef.current) {
				isNavigatingRef.current = false;
				return;
			}

			const index = compositeItem.index;
			if (!(active && index > -1 && composite.highlightedIndex !== index)) {
				return;
			}

			// If focus is currently within the tabs list, don't override the roving
			// focus highlight. This keeps keyboard navigation relative to the focused
			// item after an external/asynchronous selection change.
			const listElement = list.tabsListElement;
			if (listElement != null) {
				const activeEl = activeElement(ownerDocument(listElement));
				if (activeEl && contains(listElement, activeEl)) {
					return;
				}
			}

			// Don't highlight disabled tabs to prevent them from interfering with keyboard navigation.
			// Keyboard focus (tabIndex) should remain on an enabled tab even when a disabled tab is selected.
			if (!disabled) {
				composite.onHighlightedIndexChange(index);
			}
		},
		() => [
			active,
			compositeItem.index,
			composite.highlightedIndex,
			composite.onHighlightedIndexChange,
			disabled,
			list.tabsListElement,
		],
	);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
		focusableWhenDisabled: true,
	}));

	const tabPanelId = $derived(root.getTabPanelIdByValue(value));

	const isPressingRef = { current: false };
	const isMainButtonRef = { current: false };

	// Both callers guard on `!active`, so the current value is never re-committed.
	function activate(event: Event) {
		root.onValueChange(
			value,
			createChangeEventDetails(REASONS.none, event, undefined, {
				activationDirection: 'none' as TabsTabActivationDirection,
			}),
		);
	}

	function onclick(event: MouseEvent) {
		// React drops `click` events from the secondary button before they reach `onClick`
		// (SimpleEventPlugin); Svelte's handler sees them, so ignore them here to match.
		if (event.button === 2) {
			return;
		}

		if (active || disabled) {
			return;
		}

		activate(event);
	}

	function onfocus(event: FocusEvent) {
		if (active || disabled) {
			return;
		}

		if (
			list.activateOnFocus &&
			(!isPressingRef.current || // keyboard or touch focus
				isMainButtonRef.current) // main mouse button focus
		) {
			activate(event);
		}
	}

	function onpointerdown(event: PointerEvent) {
		if (active || disabled) {
			return;
		}

		isPressingRef.current = true;
		// Secondary presses (context menu, middle click) may focus the tab, but
		// must not activate it with `activateOnFocus`.
		isMainButtonRef.current = event.button === 0;

		// Registered for every button so a secondary press doesn't leave the tab
		// stuck in the pressing state, which would suppress later focus activation.
		const doc = ownerDocument(event.currentTarget as Element);

		function handlePointerEnd() {
			isPressingRef.current = false;
			isMainButtonRef.current = false;
			doc.removeEventListener('pointerup', handlePointerEnd);
			doc.removeEventListener('pointercancel', handlePointerEnd);
		}

		doc.addEventListener('pointerup', handlePointerEnd);
		doc.addEventListener('pointercancel', handlePointerEnd);
	}

	const tabState: TabsTabState = $derived({
		disabled,
		active,
		orientation: root.orientation,
		tabActivationDirection: root.tabActivationDirection,
	});
</script>

{#snippet content()}
	{@render children?.(tabState)}
{/snippet}

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={tabState}
	bind:ref
	refs={[buttonRef, compositeItem.compositeRef, observeTabElement]}
	stateAttributesMapping={tabsStateAttributesMapping}
	props={mergeProps(
		compositeItem.compositeProps,
		{
			role: 'tab',
			'aria-controls': tabPanelId,
			'aria-selected': active,
			id,
			onclick,
			onfocus,
			onpointerdown,
			[ACTIVE_COMPOSITE_ITEM]: active ? '' : undefined,
			onkeydowncapture() {
				isNavigatingRef.current = true;
			},
		},
		elementProps,
		getButtonProps,
	)}
	children={content}
/>
