<!-- Ported from mui/base-ui packages/react/src/select/item-indicator/SelectItemIndicator.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSelectItemContext } from '../base/react/select/item/SelectItemContext.js';
	import ItemIndicator from '../base/react/utils/ItemIndicator.svelte';
	import type { SelectItemIndicatorProps } from './types.js';

	/**
	 * Indicates whether the select item is selected.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let { ref = $bindable(null), ...componentProps }: SelectItemIndicatorProps = $props();

	const itemContext = useSelectItemContext();

	const shouldRender = $derived(componentProps.keepMounted || itemContext.selected);
</script>

{#if shouldRender}
	<ItemIndicator {...componentProps} selected={itemContext.selected} bind:ref />
{/if}
