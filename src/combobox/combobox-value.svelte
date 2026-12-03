<!-- Ported from mui/base-ui packages/react/src/combobox/value/ComboboxValue.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import {
		resolveMultipleLabels,
		resolveSelectedLabel,
	} from '../base/react/internals/resolveValueLabel.js';
	import LabelContent from '../base/react/internals/LabelContent.svelte';
	import type { ComboboxValueProps } from './types.js';

	/**
	 * The current value of the combobox.
	 * Doesn't render its own HTML element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let { children: childrenProp, placeholder }: ComboboxValueProps = $props();

	const store = useComboboxRootContext();

	const itemToStringLabel = $derived(store.useState('itemToStringLabel'));
	const selectedValue = $derived(store.useState('selectedValue'));
	const items = $derived(store.useState('items'));
	const multiple = $derived(store.useState('selectionMode') === 'multiple');
	const hasSelectedValue = $derived(store.useState('hasSelectedValue'));

	const shouldCheckNullItemLabel = $derived(
		!hasSelectedValue && placeholder != null && childrenProp == null,
	);
	const hasNullLabel = $derived(store.useState('hasNullItemLabel', shouldCheckNullItemLabel));

	// Svelte: `children` is a snippet that receives the selected value, the form React's function
	// child takes.
	const label = $derived.by(() => {
		if (childrenProp != null) {
			return undefined;
		}
		if (!hasSelectedValue && placeholder != null && !hasNullLabel) {
			return placeholder;
		}
		if (multiple && Array.isArray(selectedValue)) {
			return resolveMultipleLabels(selectedValue, items, itemToStringLabel);
		}
		return resolveSelectedLabel(selectedValue, items, itemToStringLabel);
	});
</script>

{#if childrenProp}
	{@render childrenProp(selectedValue)}
{:else}
	<LabelContent {label} />
{/if}
