<!-- Ported from mui/base-ui packages/react/src/combobox/chip-remove/ComboboxChipRemove.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useComboboxChipContext } from '../base/react/combobox/chip/ComboboxChipContext.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { getHighlightReason } from '../base/react/utils/getHighlightReason.js';
	import { findItemIndex } from '../base/react/internals/itemEquality.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxChipRemoveProps, ComboboxChipRemoveState } from './types.js';

	/**
	 * A button to remove a chip.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		disabled: disabledProp = false,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxChipRemoveProps = $props();

	const store = useComboboxRootContext();
	const chip = useComboboxChipContext();

	const comboboxDisabled = $derived(store.useState('disabled'));
	const readOnly = $derived(store.useState('readOnly'));
	const selectedValue = $derived(store.useState('selectedValue'));
	const isItemEqualToValue = $derived(store.useState('isItemEqualToValue'));

	const disabled = $derived(comboboxDisabled || disabledProp);

	const { buttonRef, getButtonProps } = useButton(() => ({
		native: nativeButton,
		disabled: disabled || readOnly,
		focusableWhenDisabled: true,
	}));

	const removeState: ComboboxChipRemoveState = $derived({
		disabled,
	});

	function clearActiveIndexForRemovedItem(removedItem: any, event: Event) {
		const activeIndex = store.state.activeIndex;

		if (activeIndex == null) {
			return;
		}

		// Try current visible list first; if not found, it's filtered out.
		// No need to clear highlight in that case since it can't equal activeIndex.
		const removedIndex = findItemIndex(
			store.context.valuesRef.current,
			removedItem,
			isItemEqualToValue,
		);
		if (removedIndex !== -1 && activeIndex === removedIndex) {
			store.context.setIndices({
				activeIndex: null,
				type: getHighlightReason(event),
				event,
			});
		}
	}

	function removeChip(event: MouseEvent | KeyboardEvent) {
		const eventDetails = createChangeEventDetails(REASONS.chipRemovePress, event);
		const index = chip.index;
		const removedItem = selectedValue[index];

		clearActiveIndexForRemovedItem(removedItem, event);

		store.context.setSelectedValue(
			selectedValue.filter((_: any, i: number) => i !== index),
			eventDetails,
		);

		store.context.inputRef.current?.focus();
		return eventDetails;
	}
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={removeState}
	bind:ref
	refs={[buttonRef]}
	props={mergeProps(
		{
			tabindex: -1,
			onmousedown(event: MouseEvent) {
				event.preventDefault();
			},
			onclick(event: MouseEvent) {
				const eventDetails = removeChip(event);
				if (!eventDetails.isPropagationAllowed) {
					event.stopPropagation();
				}
			},
			onkeydown(event: KeyboardEvent) {
				if (event.key === 'Enter' || event.key === ' ') {
					const eventDetails = removeChip(event);
					if (!eventDetails.isPropagationAllowed) {
						stopEvent(event);
					}
				}
			},
		},
		elementProps,
		getButtonProps,
	)}
	{children}
/>
