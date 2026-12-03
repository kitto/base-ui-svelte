<!--
	Ported from mui/base-ui packages/react/src/menu/item/MenuItem.tsx @ v1.9.0 (`MenuItemPlain`).
-->
<script lang="ts">
	import { REGULAR_ITEM, useMenuItem } from '../base/react/menu/item/useMenuItem.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import { useMenuFilterItem } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type { MenuItemProps, MenuItemState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		label,
		nativeButton = false,
		disabled: disabledProp = false,
		closeOnClick = true,
		children,
		...elementProps
	}: MenuItemProps = $props();

	// Hides the item once a filter root's query filters it out.
	const filterItem = useMenuFilterItem(() => ({ label }));

	const uid = $props.id();
	const { store } = useMenuRootContext();

	const listItem = useCompositeListItem(() => ({ guess: true, label }));
	const id = $derived(useBaseUiId(idProp, uid));

	const rootDisabled = $derived(store.useState('disabled'));
	const highlighted = $derived(store.useState('isActive', listItem.index));
	const nodeId = $derived(store.useState('floatingNodeId'));
	const itemProps = $derived(store.useState('itemProps'));

	const disabled = $derived(disabledProp || rootDisabled);

	const menuItem = useMenuItem(() => ({
		closeOnClick,
		disabled,
		highlighted,
		id,
		store,
		nativeButton,
		nodeId,
		itemMetadata: REGULAR_ITEM,
	}));

	const state: MenuItemState = $derived({
		disabled,
		highlighted,
	});
</script>

{#if filterItem.visible}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[menuItem.itemRef, listItem.ref, filterItem.ref]}
		props={menuItem.getItemProps(mergeProps(itemProps, elementProps))}
		{children}
	/>
{/if}
