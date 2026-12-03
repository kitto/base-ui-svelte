<!-- Ported from mui/base-ui packages/react/src/select/item/SelectItem.tsx @ v1.9.0 -->
<script lang="ts" module>
	const slotOwners = new WeakMap<unknown[], Map<number, object>>();

	function claimSlot(values: unknown[], index: number, owner: object) {
		let owners = slotOwners.get(values);
		if (!owners) {
			owners = new Map();
			slotOwners.set(values, owners);
		}
		owners.set(index, owner);
	}

	function releaseSlot(values: unknown[], index: number, owner: object) {
		const owners = slotOwners.get(values);
		if (owners && owners.get(index) !== owner) {
			return false;
		}
		owners?.delete(index);
		return true;
	}
</script>

<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { setSelectItemContext } from '../base/react/select/item/SelectItemContext.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		compareItemEquality,
		removeItem,
		resolveSelectedIndex,
	} from '../base/react/internals/itemEquality.js';
	import { isVirtualClick } from '../base/react/floating-ui-react/utils/event.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectItemProps, SelectItemState } from './types.js';

	/**
	 * An individual option in the select popup.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		value: itemValue = null,
		label,
		disabled: disabledProp = false,
		nativeButton = false,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectItemProps = $props();

	const textRef: { current: HTMLElement | null } = { current: null };
	const listItem = useCompositeListItem(() => ({
		guess: true,
		label,
		textRef,
	}));

	const store = useSelectRootContext();
	const itemRoot = $derived(store.useState('itemRoot'));
	const itemProps = $derived(itemRoot.props);
	const multiple = $derived(itemRoot.multiple);
	const selectDisabled = $derived(itemRoot.disabled);
	const readOnly = $derived(itemRoot.readOnly);
	const isItemEqualToValue = $derived(itemRoot.isItemEqualToValue);
	const disabled = $derived(selectDisabled || disabledProp);
	const index = $derived(listItem.index);
	const highlighted = $derived(store.useState('isActive', index));
	const open = $derived(store.useState('open'));
	const selected = $derived(store.useState('isSelected', itemValue));
	const selectedByFocus = $derived(store.useState('isSelectedByFocus', index));

	const itemRef: { current: HTMLDivElement | null } = { current: null };

	// PORT: React runs every item's effect cleanup in a commit before any setup, so a reordered
	// item never deletes the slot another item just claimed. Svelte runs each effect's cleanup and
	// setup together, so a cleanup only clears the slot while this item still owns it.
	const slotOwner = {};

	useIsoLayoutEffect(
		() => {
			const values = store.context.valuesRef.current;
			const currentIndex = index;
			values[currentIndex] = itemValue;
			claimSlot(values, currentIndex, slotOwner);

			return () => {
				if (releaseSlot(values, currentIndex, slotOwner)) {
					delete values[currentIndex];
				}
			};
		},
		() => [index, itemValue, store],
	);

	useIsoLayoutEffect(
		() => {
			const selectedValue = store.state.value;

			const currentIndex = store.state.selectedIndex;
			let nextIndex = currentIndex;
			let claims: boolean;
			if (multiple && Array.isArray(selectedValue)) {
				// The claiming item also owns the text ref that aligns the popup.
				nextIndex = resolveSelectedIndex(
					index,
					itemValue,
					store.context.valuesRef.current,
					selectedValue,
					isItemEqualToValue,
					currentIndex,
				);
				claims = nextIndex === index;
				if (index === currentIndex && !claims) {
					store.context.selectedItemTextRef.current = null;
				}
			} else {
				claims =
					selectedValue !== undefined &&
					compareItemEquality(itemValue, selectedValue, isItemEqualToValue);
				if (claims) {
					nextIndex = index;
				}
			}
			store.set('selectedIndex', nextIndex);

			// Make sure SelectPopup can measure the selected item on first open.
			// SelectItemText can still update this ref later when focus moves.
			if (claims && textRef.current) {
				store.context.selectedItemTextRef.current = textRef.current;
			}
		},
		() => [index, multiple, isItemEqualToValue, store, itemValue],
	);

	let pointerType: string = 'mouse';
	let allowMouseSelection = false;

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		focusableWhenDisabled: true,
		native: nativeButton,
		composite: true,
	}));

	const itemState: SelectItemState = $derived({
		disabled,
		selected,
		highlighted,
	});

	function commitSelection(event: MouseEvent | KeyboardEvent | PointerEvent) {
		// A forced-open select (`open`/`defaultOpen`) can still receive item activations even
		// when the root is disabled or read-only, so guard the commit here too.
		if (selectDisabled || readOnly) {
			return;
		}

		const selectedValue = store.state.value;
		if (multiple) {
			const currentValue = Array.isArray(selectedValue) ? selectedValue : [];
			const nextValue = selected
				? removeItem(currentValue, itemValue, isItemEqualToValue)
				: [...currentValue, itemValue];
			store.context.setValue(nextValue, createChangeEventDetails(REASONS.itemPress, event));
		} else {
			store.context.setValue(itemValue, createChangeEventDetails(REASONS.itemPress, event));
			store.context.setOpen(false, createChangeEventDetails(REASONS.itemPress, event));
		}
	}

	function resetDragMovement() {
		store.context.selectionRef.current.dragY = 0;
	}

	const defaultProps = $derived({
		role: 'option',
		'aria-selected': selected,
		tabindex: open && highlighted ? 0 : -1,
		onkeydown(event: KeyboardEvent) {
			store.set('activeIndex', index);

			if (event.key === ' ' && store.context.typingRef.current) {
				// `useButton` skips Space activation for `role="option"` items when the keydown
				// is `defaultPrevented`, keeping typeahead spaces from committing a selection.
				event.preventDefault();
			}
		},
		onclick(event: MouseEvent) {
			const isMouseClick = pointerType !== 'touch';
			const clickPointerType = (event as PointerEvent).pointerType;
			const isVirtualMouseClick =
				isMouseClick &&
				isVirtualClick(event) &&
				// Generic no-pointer `detail === 0` clicks stay tied to highlight state. Virtual
				// clicks that carry browser pointer data, including an empty string from assistive
				// technology, can activate unhighlighted items.
				(clickPointerType !== undefined || highlighted);
			// With alignItemWithTrigger, opening can place an item under the cursor. Real mouse
			// clicks must start on the item, while virtual clicks represent explicit keyboard or
			// assistive technology activation.
			const isInvalidMouseClick = isMouseClick && !isVirtualMouseClick && !allowMouseSelection;

			allowMouseSelection = false;

			if (disabled || isInvalidMouseClick) {
				return;
			}

			commitSelection(event);
		},
		onpointerenter(event: PointerEvent) {
			pointerType = event.pointerType;
		},
		onpointermove(event: PointerEvent) {
			if (event.pointerType === 'mouse' && event.buttons === 1) {
				const selection = store.context.selectionRef.current;
				selection.dragY += event.movementY;

				if (selection.dragY ** 2 >= 64) {
					selection.allowUnselectedMouseUp = true;
				}
			}
		},
		onpointerdown(event: PointerEvent) {
			pointerType = event.pointerType;
			allowMouseSelection = true;
			resetDragMovement();
		},
		onmouseup() {
			resetDragMovement();

			if (disabled || pointerType === 'touch') {
				return;
			}

			// Regular clicks are committed by the click event.
			if (allowMouseSelection) {
				return;
			}

			const disallowSelectedMouseUp =
				!store.context.selectionRef.current.allowSelectedMouseUp && selected;
			const disallowUnselectedMouseUp =
				!store.context.selectionRef.current.allowUnselectedMouseUp && !selected;

			if (disallowSelectedMouseUp || disallowUnselectedMouseUp) {
				return;
			}

			allowMouseSelection = true;
			itemRef.current?.click();
			allowMouseSelection = false;
		},
	});

	setSelectItemContext({
		get selected() {
			return selected;
		},
		get index() {
			return index;
		},
		textRef,
		get selectedByFocus() {
			return selectedByFocus;
		},
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={itemState}
	bind:ref
	refs={[buttonRef, listItem.ref, itemRef]}
	props={mergeProps(itemProps, defaultProps, elementProps, getButtonProps)}
	{children}
/>
