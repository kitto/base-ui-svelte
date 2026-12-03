<!--
	Ported from mui/base-ui packages/react/src/menu/link-item/MenuLinkItem.tsx @ v1.9.0
	(`MenuLinkItemPlain`).
-->
<script lang="ts">
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { useMenuItemCommonProps } from '../base/react/menu/item/useMenuItemCommonProps.svelte.js';
	import { REGULAR_ITEM } from '../base/react/menu/item/useMenuItem.svelte.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import { useMenuFilterItem } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type { MenuLinkItemProps, MenuLinkItemState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		label,
		closeOnClick = false,
		children,
		...elementProps
	}: MenuLinkItemProps = $props();

	// Hides the item once a filter root's query filters it out.
	const filterItem = useMenuFilterItem(() => ({ label }));

	const uid = $props.id();
	const { store } = useMenuRootContext();

	const linkRef: { current: HTMLElement | null } = { current: null };

	const listItem = useCompositeListItem(() => ({ guess: true, label }));
	const id = $derived(useBaseUiId(idProp, uid));

	const highlighted = $derived(store.useState('isActive', listItem.index));
	const nodeId = $derived(store.useState('floatingNodeId'));
	const itemProps = $derived(store.useState('itemProps'));

	const typingRef = store.context.typingRef;

	const { getButtonProps, buttonRef } = useButton(() => ({
		native: false,
		composite: true,
	}));

	const commonProps = useMenuItemCommonProps(() => ({
		closeOnClick,
		highlighted,
		id,
		nodeId,
		store,
		typingRef,
		itemRef: linkRef,
		itemMetadata: REGULAR_ITEM,
	}));

	const state: MenuLinkItemState = $derived({ highlighted });
</script>

{#if filterItem.visible}
	<RenderElement
		tag="a"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[linkRef, buttonRef, listItem.ref, filterItem.ref]}
		props={mergeProps(commonProps(), mergeProps(itemProps, elementProps), getButtonProps)}
		{children}
	/>
{/if}
