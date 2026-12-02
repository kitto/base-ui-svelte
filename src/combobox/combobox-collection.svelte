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
</script>

{#each itemsToRender as item, index (index)}
	{@render children(item, index)}
{/each}
