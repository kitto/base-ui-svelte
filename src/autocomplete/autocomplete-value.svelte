<!-- Ported from mui/base-ui packages/react/src/autocomplete/value/AutocompleteValue.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxInputValueContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import type { AutocompleteValueProps } from './types.js';

	/**
	 * The current value of the autocomplete.
	 * Doesn't render its own HTML element.
	 *
	 * Documentation: [Base UI Autocomplete](https://base-ui.com/react/components/autocomplete)
	 */
	let { children }: AutocompleteValueProps = $props();

	const inputValue = useComboboxInputValueContext();
</script>

{#if children}
	{@render children(String(inputValue.current))}
{:else}
	{inputValue.current}
{/if}
