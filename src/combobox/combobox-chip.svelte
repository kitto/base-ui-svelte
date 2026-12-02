<!-- Ported from mui/base-ui packages/react/src/combobox/chip/ComboboxChip.tsx @ v1.9.0 -->
<script lang="ts">
	import { flushSync } from 'svelte';
	import { useComboboxChipsContext } from '../base/react/combobox/chips/ComboboxChipsContext.js';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { setComboboxChipContext } from '../base/react/combobox/chip/ComboboxChipContext.js';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import {
		getChipNavigationKeys,
		getIndexAfterChipRemoval,
	} from '../base/react/combobox/utils/parts.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxChipProps, ComboboxChipState } from './types.js';

	/**
	 * An individual chip that represents a value in a multiselectable input.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxChipProps = $props();

	const store = useComboboxRootContext();
	const { chipsRef } = useComboboxChipsContext()!;
	const direction = useDirection();

	const disabled = $derived(store.useState('disabled'));
	const readOnly = $derived(store.useState('readOnly'));
	const selectedValue = $derived(store.useState('selectedValue'));

	const listItem = useCompositeListItem();
	const index = $derived(listItem.index);

	function handleKeyDown(event: KeyboardEvent) {
		let nextIndex: number | undefined = index;
		const [previousChipKey, nextChipKey] = getChipNavigationKeys(direction());

		if (event.key === previousChipKey) {
			event.preventDefault();
			if (index > 0) {
				nextIndex = index - 1;
			} else {
				nextIndex = undefined;
			}
		} else if (event.key === nextChipKey) {
			event.preventDefault();
			if (index < chipsRef.current.length - 1) {
				nextIndex = index + 1;
			} else {
				nextIndex = undefined;
			}
		} else if (event.key === 'Backspace' || event.key === 'Delete') {
			nextIndex = getIndexAfterChipRemoval(index, selectedValue.length);

			stopEvent(event);

			const currentIndex = index;
			const currentSelectedValue = selectedValue;
			// Commit the removal before focusing so `chipsRef` reflects the remaining chips.
			flushSync(() => {
				store.context.setIndices({
					activeIndex: null,
					selectedIndex: null,
					type: REASONS.keyboard,
					event,
				});
				store.context.setSelectedValue(
					currentSelectedValue.filter((_: any, i: number) => i !== currentIndex),
					createChangeEventDetails(REASONS.none, event),
				);
			});
		} else if (event.key === 'Enter' || event.key === ' ') {
			stopEvent(event);
			nextIndex = undefined;
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			stopEvent(event);
			// The input may mount when opening.
			flushSync(() => {
				store.context.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
			});
			nextIndex = undefined;
		} else if (
			// Check for printable characters (letters, numbers, symbols)
			event.key.length === 1 &&
			!event.ctrlKey &&
			!event.metaKey &&
			!event.altKey
		) {
			nextIndex = undefined;
		}

		return nextIndex;
	}

	const chipState: ComboboxChipState = $derived({
		disabled,
	});

	setComboboxChipContext({
		get index() {
			return index;
		},
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={chipState}
	bind:ref
	refs={[listItem.ref]}
	props={mergeProps(
		{
			tabindex: -1,
			'aria-disabled': disabled || undefined,
			'aria-readonly': readOnly || undefined,
			onkeydown(event: KeyboardEvent) {
				if (disabled || readOnly) {
					return;
				}

				const nextIndex = handleKeyDown(event);

				if (nextIndex === undefined) {
					store.context.inputRef.current?.focus();
				} else {
					chipsRef.current[nextIndex]?.focus();
				}
			},
		},
		elementProps,
	)}
	{children}
/>
