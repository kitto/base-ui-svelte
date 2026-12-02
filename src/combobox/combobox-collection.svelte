<!-- Ported from mui/base-ui packages/react/src/combobox/collection/ComboboxCollection.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxDerivedItemsContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useGroupCollectionContext } from '../base/react/combobox/collection/GroupCollectionContext.js';
	import type { ComboboxCollectionProps } from './types.js';

	/**
	 * Renders filtered list items.
	 * Doesn't render its own HTML element.
	 *
	 * If rendering a flat list, pass a snippet to `children` that receives each item and index.
	 * If rendering grouped items, use the `Combobox.Group` part and its `items` prop instead.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let { children }: ComboboxCollectionProps = $props();

	const derivedItems = useComboboxDerivedItemsContext();
	const groupContext = useGroupCollectionContext();

	const itemsToRender = $derived(groupContext ? groupContext.items : derivedItems.filteredItems);
	// Svelte: React's function child sets each item's `key`, usually the item itself. Key by the
	// item so filtering keeps each item's element, and by index when the list repeats an item.
	const keyByItem = $derived(new Set(itemsToRender).size === itemsToRender.length);
</script>

{#each itemsToRender as item, index (keyByItem ? item : index)}
	{@render children(item, index)}
{/each}
