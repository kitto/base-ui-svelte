<!-- Ported from mui/base-ui packages/react/src/combobox/item-indicator/ComboboxItemIndicator.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxItemContext } from '../base/react/combobox/item/ComboboxItemContext.js';
	import ItemIndicator from '../base/react/utils/ItemIndicator.svelte';
	import type { ComboboxItemIndicatorProps } from './types.js';

	/**
	 * Indicates whether the item is selected.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let { ref = $bindable(null), ...componentProps }: ComboboxItemIndicatorProps = $props();

	const itemContext = useComboboxItemContext();

	const shouldRender = $derived(componentProps.keepMounted || itemContext.selected);
</script>

{#if shouldRender}
	<ItemIndicator {...componentProps} selected={itemContext.selected} bind:ref />
{/if}
