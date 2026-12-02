<!--
	Ported from mui/base-ui packages/react/src/menu/radio-item/MenuRadioItem.tsx @ v1.9.0
	(`MenuRadioItemPlain`).
-->
<script lang="ts">
	import { NOOP } from '../base/utils/empty.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useMenuRadioGroupContext } from '../base/react/menu/radio-group/MenuRadioGroupContext.svelte.js';
	import { setMenuRadioItemContext } from '../base/react/menu/radio-item/MenuRadioItemContext.svelte.js';
	import { itemMapping } from '../base/react/menu/utils/stateAttributesMapping.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { REGULAR_ITEM, useMenuItem } from '../base/react/menu/item/useMenuItem.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import type { MenuRoot } from '../base/react/menu/root/MenuRoot.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import { useMenuFilterItem } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type { MenuRadioItemProps, MenuRadioItemState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		label,
		nativeButton = false,
		disabled: disabledProp = false,
		closeOnClick = false,
		value,
		children,
		...elementProps
	}: MenuRadioItemProps = $props();

	// Hides the item once a filter root's query filters it out.
	const filterItem = useMenuFilterItem(() => ({ label }));

	const uid = $props.id();
	const { store } = useMenuRootContext();
	const group = useMenuRadioGroupContext();

	const listItem = useCompositeListItem(() => ({ guess: true, label }));
	const id = $derived(useBaseUiId(idProp, uid));

	const highlighted = $derived(store.useState('isActive', listItem.index));
	const nodeId = $derived(store.useState('floatingNodeId'));
	const itemProps = $derived(store.useState('itemProps'));
	const rootDisabled = $derived(store.useState('disabled'));

	const disabled = $derived(disabledProp || group.disabled || rootDisabled);
	const checked = $derived(group.value === value);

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

	const state: MenuRadioItemState = $derived({
		disabled,
		highlighted,
		checked,
	});

	setMenuRadioItemContext({
		get checked() {
			return checked;
		},
		get highlighted() {
			return highlighted;
		},
		get disabled() {
			return disabled;
		},
	});

	function handleClick(event: MouseEvent) {
		const details = createChangeEventDetails(REASONS.itemPress, event, undefined, {
			preventUnmountOnClose: NOOP,
		}) as MenuRoot.ChangeEventDetails;

		group.setValue(value, details);
	}
</script>

{#snippet content()}
	{@render children?.(state)}
{/snippet}

{#if filterItem.visible}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[menuItem.itemRef, listItem.ref, filterItem.ref]}
		stateAttributesMapping={itemMapping}
		props={menuItem.getItemProps(
			mergeProps(
				itemProps,
				{
					role: 'menuitemradio',
					'aria-checked': checked,
					onclick: handleClick,
				},
				elementProps,
			),
		)}
		children={content}
	/>
{/if}
