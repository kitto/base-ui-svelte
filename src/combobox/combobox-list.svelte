<!-- Ported from mui/base-ui packages/react/src/combobox/list/ComboboxList.tsx @ v1.9.0 -->
<script lang="ts">
	import {
		useComboboxDerivedItemsContext,
		useComboboxFloatingContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useComboboxPositionerContext } from '../base/react/combobox/positioner/ComboboxPositionerContext.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { clickHighlightedItem } from '../base/react/combobox/utils/parts.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import ComboboxCollection from './combobox-collection.svelte';
	import type { ComboboxListProps, ComboboxListState } from './types.js';

	/**
	 * A list container for the items.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		item,
		...elementProps
	}: ComboboxListProps = $props();

	const store = useComboboxRootContext();
	const floatingRootContext = useComboboxFloatingContext();
	const hasPositionerContext = Boolean(useComboboxPositionerContext(true));
	const derivedItems = useComboboxDerivedItemsContext();

	const selectionMode = $derived(store.useState('selectionMode'));
	const grid = $derived(store.useState('grid'));
	const readOnly = $derived(store.useState('readOnly'));
	const listProps = $derived(store.useState('listProps'));
	const virtualized = $derived(store.useState('virtualized'));
	const forceMounted = $derived(store.useState('forceMounted'));

	const multiple = $derived(selectionMode === 'multiple');
	const empty = $derived(derivedItems.filteredItems.length === 0);

	const setPositionerElement = store.useStateSetter('positionerElement');
	const setListElement = store.useStateSetter('listElement');

	const listState: ComboboxListState = $derived({
		empty,
	});

	const floatingId = $derived(floatingRootContext.useState('floatingId'));

	// With the `items` prop, typeahead labels are derived from the items so they survive the list
	// unmounting (unmounting clears the registered labels). Rendered labels only need to be
	// registered when the list is force-mounted to match browser autofill against rendered text.
	const labelsRef = $derived(
		derivedItems.hasItems && !forceMounted ? undefined : store.context.labelsRef,
	);
</script>

{#snippet content()}
	<!-- Svelte: the `item` snippet is the "closed template" form of React's function child. It is
	wrapped in a `Combobox.Collection` that reads the filtered items. -->
	{#if item}
		<ComboboxCollection children={item} />
	{:else}
		{@render children?.()}
	{/if}
{/snippet}

{#snippet element()}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={listState}
		bind:ref
		refs={[
			setListElement as (element: HTMLElement | null) => void,
			hasPositionerContext ? null : (setPositionerElement as (element: HTMLElement | null) => void),
		]}
		props={mergeProps(
			listProps,
			{
				tabindex: -1,
				id: floatingId,
				role: grid ? 'grid' : 'listbox',
				'aria-multiselectable': multiple ? 'true' : undefined,
				// On a grid the attribute describes cell editability, not selection, so it's left to the
				// combobox element in that mode.
				'aria-readonly': !grid && readOnly ? true : undefined,
				onkeydown(event: KeyboardEvent) {
					if (store.state.disabled || store.state.readOnly) {
						return;
					}

					if (event.key === 'Enter') {
						const activeIndex = store.state.activeIndex;

						if (activeIndex == null) {
							// Allow form submission when no item is highlighted.
							return;
						}

						stopEvent(event);
						clickHighlightedItem(store, activeIndex, event);
					}
				},
			},
			elementProps,
		)}
		children={content}
	/>
{/snippet}

{#if virtualized}
	{@render element()}
{:else}
	<CompositeList elementsRef={store.context.listRef} {labelsRef}>
		{@render element()}
	</CompositeList>
{/if}
