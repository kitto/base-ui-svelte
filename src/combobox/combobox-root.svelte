<!--
	Ported from mui/base-ui packages/react/src/combobox/root/ComboboxRoot.tsx @ v1.9.0
	Svelte: `value` and `inputValue` are bindable and `inputRef` binds the hidden input (see
	DIVERGENCES.md).
-->
<script lang="ts" generics="Value, Multiple extends boolean | undefined = false, Item = Value">
	import AriaCombobox from '../base/react/combobox/root/AriaCombobox.svelte';
	import type { ComboboxRootProps } from './types.js';

	/**
	 * Groups all parts of the combobox.
	 * Doesn't render its own HTML element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		multiple = false as Multiple,
		defaultValue,
		value = $bindable(),
		onValueChange,
		inputValue = $bindable(),
		autoComplete,
		inputRef = $bindable(),
		...other
	}: ComboboxRootProps<Value, Multiple, Item> = $props();

	function commitValue(nextValue: any) {
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled combobox writes the new value
		// back to the parent's binding.
		if (value !== undefined) {
			value = nextValue;
		}
	}

	function commitInputValue(nextValue: string) {
		// DIVERGENCE: `inputValue` is bindable, as `value` is.
		if (inputValue !== undefined) {
			inputValue = nextValue;
		}
	}
</script>

<AriaCombobox
	{...other as any}
	selectionMode={multiple ? 'multiple' : 'single'}
	selectedValue={value}
	defaultSelectedValue={defaultValue}
	onSelectedValueChange={onValueChange}
	onSelectedValueCommit={commitValue}
	{inputValue}
	onInputValueCommit={commitInputValue}
	formAutoComplete={autoComplete}
	bind:inputRef
/>
