<!--
	Ported from mui/base-ui packages/react/src/combobox/root/ComboboxRoot.tsx @ v1.9.0
	Svelte: `value` and `inputValue` are bindable and `inputRef` binds the hidden input (see
	DIVERGENCES.md).
-->
<script lang="ts" generics="Value, Multiple extends boolean | undefined = false, Item = Value">
	import { shouldWriteOpen } from '../internal/bindable-open.js';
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
		onInputValueChange,
		autoComplete,
		inputRef = $bindable(),
		// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
		open = $bindable(),
		onOpenChange,
		...other
	}: ComboboxRootProps<Value, Multiple, Item> = $props();

	// The props as they were before the change callbacks ran. A parent that updates its state in
	// `onValueChange` (accepting, remapping or reverting the change) has answered it, so its value is
	// left alone, as Base UI leaves a controlled prop to the parent.
	let valueBeforeChange: unknown;
	let inputValueBeforeChange: unknown;

	function handleValueChange(...args: Parameters<NonNullable<typeof onValueChange>>) {
		valueBeforeChange = value;
		onValueChange?.(...args);
	}

	function handleInputValueChange(...args: Parameters<NonNullable<typeof onInputValueChange>>) {
		inputValueBeforeChange = inputValue;
		onInputValueChange?.(...args);
	}

	function commitValue(nextValue: any) {
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled combobox writes the new value
		// back to the parent's binding.
		if (value !== undefined && value === valueBeforeChange) {
			value = nextValue;
		}
	}

	function commitInputValue(nextValue: string) {
		// DIVERGENCE: `inputValue` is bindable, as `value` is.
		if (inputValue !== undefined && inputValue === inputValueBeforeChange) {
			inputValue = nextValue;
		}
	}

	function handleOpenChange(...args: Parameters<NonNullable<typeof onOpenChange>>) {
		onOpenChange?.(...args);
		if (shouldWriteOpen(open, args[1])) {
			open = args[0];
		}
	}
</script>

<AriaCombobox
	{...other as any}
	{open}
	onOpenChange={handleOpenChange}
	selectionMode={multiple ? 'multiple' : 'single'}
	selectedValue={value}
	defaultSelectedValue={defaultValue}
	onSelectedValueChange={handleValueChange}
	onSelectedValueCommit={commitValue}
	{inputValue}
	onInputValueChange={handleInputValueChange}
	onInputValueCommit={commitInputValue}
	formAutoComplete={autoComplete}
	bind:inputRef
/>
