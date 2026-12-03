<!--
	Ported from mui/base-ui packages/react/src/menu/checkbox-item/MenuCheckboxItem.tsx @ v1.9.0
	(`MenuCheckboxItem` and `MenuCheckboxItemPlain` in one part).
-->
<script lang="ts">
	import { NOOP } from '../base/utils/empty.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { setMenuCheckboxItemContext } from '../base/react/menu/checkbox-item/MenuCheckboxItemContext.svelte.js';
	import { REGULAR_ITEM, useMenuItem } from '../base/react/menu/item/useMenuItem.svelte.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { itemMapping } from '../base/react/menu/utils/stateAttributesMapping.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import { useMenuFilterItem } from '../base/react/menu/filter-root/MenuFilterContext.svelte.js';
	import type {
		MenuCheckboxItemChangeEventDetails,
		MenuCheckboxItemProps,
		MenuCheckboxItemState,
	} from './types.js';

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
		checked: checkedProp = $bindable(),
		defaultChecked,
		onCheckedChange,
		children,
		...elementProps
	}: MenuCheckboxItemProps = $props();

	// Hides the item once a filter root's query filters it out.
	const filterItem = useMenuFilterItem(() => ({ label }));

	// Owned above the element so an uncontrolled item keeps its state while a filter hides it.
	const checkedState = useControlled({
		controlled: () => checkedProp,
		default: () => defaultChecked ?? false,
		name: 'MenuCheckboxItem',
		state: 'checked',
	});
	const checked = $derived(checkedState.value);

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

	const state: MenuCheckboxItemState = $derived({
		disabled,
		highlighted,
		checked,
	});

	setMenuCheckboxItemContext({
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
		}) as MenuCheckboxItemChangeEventDetails;

		const nextChecked = !checked;
		onCheckedChange?.(nextChecked, details);
		if (!details.isCanceled) {
			checkedState.setValue(nextChecked);
			// DIVERGENCE: `checked` is bindable (PORTING.md), so a controlled item writes the new value
			// back to the parent's binding.
			if (checkedProp !== undefined) {
				checkedProp = nextChecked;
			}
		}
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
					role: 'menuitemcheckbox',
					'aria-checked': checked,
					onclick: handleClick,
				},
				elementProps,
			),
		)}
		children={content}
	/>
{/if}
