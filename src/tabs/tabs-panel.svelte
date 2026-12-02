<!-- Ported from mui/base-ui packages/react/src/tabs/panel/TabsPanel.tsx @ v1.9.0 -->
<script lang="ts">
	import { inertValue } from '../base/utils/inertValue.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import { transitionStatusMapping } from '../base/react/internals/stateAttributesMapping.js';
	import { useOpenChangeComplete } from '../base/react/internals/useOpenChangeComplete.svelte.js';
	import { useTransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { tabsStateAttributesMapping } from '../base/react/tabs/root/stateAttributesMapping.js';
	import { useTabsRootContext } from '../base/react/tabs/root/TabsRootContext.js';
	import * as TabsPanelDataAttributes from '../base/react/tabs/panel/TabsPanelDataAttributes.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { TabsPanelProps, TabsPanelState } from './types.js';

	const stateAttributesMapping: StateAttributesMapping<TabsPanelState> = {
		...tabsStateAttributesMapping,
		...transitionStatusMapping,
	};

	/**
	 * A panel displayed when the corresponding tab is active.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Tabs](https://base-ui.com/react/components/tabs)
	 */
	let {
		class: className,
		value,
		render,
		keepMounted = false,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TabsPanelProps = $props();

	const uid = $props.id();

	const root = useTabsRootContext();

	const id = useBaseUiId(undefined, uid);

	const listItem = useCompositeListItem();

	const open = $derived(value === root.value);
	const transition = useTransitionStatus(() => open);
	const hidden = $derived(!transition.mounted);

	const correspondingTabId = $derived(root.getTabIdByPanelValue(value));

	const panelState: TabsPanelState = $derived({
		hidden,
		orientation: root.orientation,
		tabActivationDirection: root.tabActivationDirection,
		transitionStatus: transition.transitionStatus,
	});

	const panelRef: { current: HTMLDivElement | null } = { current: null };

	useOpenChangeComplete(() => ({
		open,
		ref: panelRef,
		onComplete() {
			if (!open) {
				transition.setMounted(false);
			}
		},
	}));

	useIsoLayoutEffect(
		() => {
			if (id == null || (hidden && !keepMounted)) {
				return undefined;
			}

			return root.registerMountedTabPanel(value, id);
		},
		() => [hidden, keepMounted, value, id, root.registerMountedTabPanel],
	);

	const shouldRender = $derived(keepMounted || transition.mounted);
</script>

{#if shouldRender}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={panelState}
		bind:ref
		refs={[listItem.ref, panelRef]}
		{stateAttributesMapping}
		props={mergeProps(
			{
				'aria-labelledby': correspondingTabId,
				hidden,
				id,
				role: 'tabpanel',
				tabindex: open ? 0 : -1,
				inert: inertValue(!open),
				[TabsPanelDataAttributes.index]: listItem.index,
			},
			elementProps,
		)}
		{children}
	/>
{/if}
