<!--
	Ported from mui/base-ui packages/react/src/autocomplete/root/AutocompleteRoot.tsx @ v1.9.0
	Svelte: `value` is bindable and `inputRef` binds the hidden input (see DIVERGENCES.md).
-->
<script lang="ts" generics="ItemValue">
	import { shouldWriteOpen } from '../internal/bindable-open.js';
	import { untrack } from 'svelte';
	import AriaCombobox from '../base/react/combobox/root/AriaCombobox.svelte';
	import type { AriaCombobox as AriaComboboxNamespace } from '../base/react/combobox/root/AriaCombobox.types.js';
	import { useCoreFilter } from '../base/react/combobox/root/utils/useFilter.js';
	import { stringifyAsLabel } from '../base/react/internals/resolveValueLabel.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import type { AutocompleteRootChangeEventDetails, AutocompleteRootProps } from './types.js';

	/**
	 * Groups all parts of the autocomplete.
	 * Doesn't render its own HTML element.
	 *
	 * Documentation: [Base UI Autocomplete](https://base-ui.com/react/components/autocomplete)
	 */
	let {
		openOnInputClick = false,
		value = $bindable(),
		defaultValue,
		onValueChange,
		mode = 'list',
		itemToStringValue,
		inputRef = $bindable(),
		// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
		open = $bindable(),
		onOpenChange,
		...other
	}: AutocompleteRootProps<ItemValue> = $props();

	// Inline completion writes the highlighted label into the input, which `readOnly` must prevent.
	const enableInline = $derived((mode === 'inline' || mode === 'both') && !other.readOnly);
	const staticItems = $derived(mode === 'inline' || mode === 'none');

	// Mirror the typed value for uncontrolled usage so we can compose the temporary
	// inline input value.
	const isControlled = $derived(value !== undefined);
	let internalValue = $state.raw<AutocompleteRootProps<ItemValue>['value']>(
		untrack(() => defaultValue ?? ''),
	);
	let inlineInputValue = $state.raw('');

	$effect(() => {
		void value;
		if (isControlled || !enableInline) {
			inlineInputValue = '';
		}
	});

	// Compose the input value shown to the user: inline value takes precedence when present.
	const resolvedInputValue = $derived.by(() => {
		if (enableInline && inlineInputValue !== '') {
			return inlineInputValue;
		}
		if (isControlled) {
			return value ?? '';
		}
		return internalValue;
	});

	const collator = $derived(useCoreFilter({ locale: other.locale }));

	const resolvedQuery = $derived(String((isControlled ? value : internalValue) ?? '').trim());
	const resolvedFilter = $derived(
		staticItems || other.filter === null ? null : (other.filter ?? collator.contains),
	);

	// The prop as it was before `onValueChange` ran. A parent that updates its state there has
	// answered the change, so its value is left alone, as Base UI leaves a controlled prop to it.
	let valueBeforeChange: unknown;

	function handleValueChange(nextValue: string, eventDetails: AutocompleteRootChangeEventDetails) {
		inlineInputValue = '';
		if (!isControlled) {
			internalValue = nextValue;
		}
		valueBeforeChange = value;
		onValueChange?.(nextValue, eventDetails);
	}

	function commitValue(nextValue: string) {
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled autocomplete writes the new
		// value back to the parent's binding.
		if (value !== undefined && value === valueBeforeChange) {
			value = nextValue;
		}
	}

	function handleItemHighlighted(
		highlightedValue: any,
		eventDetails: AriaComboboxNamespace.HighlightEventDetails,
	) {
		other.onItemHighlighted?.(highlightedValue, eventDetails);

		if (eventDetails.reason === REASONS.pointer) {
			return;
		}

		inlineInputValue =
			enableInline && highlightedValue != null
				? stringifyAsLabel(highlightedValue, itemToStringValue)
				: '';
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
	itemToStringLabel={itemToStringValue}
	{openOnInputClick}
	selectionMode="none"
	fillInputOnItemPress
	filter={resolvedFilter}
	filterQuery={// Inline completion temporarily changes the displayed input without changing this query.
	mode === 'both' ? resolvedQuery : undefined}
	autoComplete={mode}
	inputValue={resolvedInputValue}
	defaultInputValue={defaultValue}
	onInputValueChange={handleValueChange}
	onInputValueCommit={commitValue}
	onItemHighlighted={handleItemHighlighted}
	bind:inputRef
/>
