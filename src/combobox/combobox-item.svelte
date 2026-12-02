<!-- Ported from mui/base-ui packages/react/src/combobox/item/ComboboxItem.tsx @ v1.9.0 -->
<script lang="ts" module>
	// Svelte: a remounted item's effects can run before the effects of the item it replaces are
	// cleaned up, so each registry slot remembers its owner and a stale cleanup leaves it alone.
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
	import { flushSync, untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import {
		useComboboxDerivedItemsContext,
		useComboboxHasItemsContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { useCompositeListItem } from '../base/react/internals/composite/list/useCompositeListItem.svelte.js';
	import { setComboboxItemContext } from '../base/react/combobox/item/ComboboxItemContext.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { useComboboxRowContext } from '../base/react/combobox/row/ComboboxRowContext.js';
	import {
		compareItemEquality,
		findItemIndex,
		resolveSelectedIndex,
	} from '../base/react/internals/itemEquality.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxItemProps, ComboboxItemState } from './types.js';

	/**
	 * An individual item in the list.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		value: itemValue = null,
		index: indexProp,
		disabled: disabledProp = false,
		nativeButton = false,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxItemProps = $props();

	const store = useComboboxRootContext();
	// `virtualized` (and whether an item provides an explicit `index`) must be stable for an
	// item's lifetime, as React picks a different component for each.
	const virtualized = untrack(() => store.state.virtualized);
	const usesFilterIndex = untrack(() => virtualized && indexProp == null);
	const derivedItems = useComboboxDerivedItemsContext();

	const indexFromFilter = $derived.by(() => {
		if (!usesFilterIndex) {
			return undefined;
		}
		const isItemEqualToValue = store.useState('isItemEqualToValue');
		return findItemIndex(derivedItems.flatFilteredValues, itemValue ?? null, isItemEqualToValue);
	});

	const textRef: { current: HTMLElement | null } = { current: null };
	const listItem = useCompositeListItem(() => ({
		guess: true,
		index: indexProp,
		textRef,
	}));

	const isRow = useComboboxRowContext();
	const hasItems = useComboboxHasItemsContext();

	const itemRoot = $derived(store.useState('itemRoot'));
	const itemProps = $derived(itemRoot.props);
	const rootId = $derived(itemRoot.id);
	const selectionMode = $derived(itemRoot.selectionMode);
	const rootDisabled = $derived(itemRoot.disabled);
	const readOnly = $derived(itemRoot.readOnly);
	const isItemEqualToValue = $derived(itemRoot.isItemEqualToValue);

	const disabled = $derived(rootDisabled || disabledProp);
	const selectable = $derived(selectionMode !== 'none');
	const index = $derived(indexProp ?? indexFromFilter ?? listItem.index);
	const hasRegistered = $derived(index !== -1);

	const highlighted = $derived(store.useState('isActive', index));
	const matchesSelectedValue = $derived(store.useState('isSelected', itemValue));

	const itemRef: { current: HTMLDivElement | null } = { current: null };

	const id = $derived(rootId != null && hasRegistered ? `${rootId}-${index}` : undefined);
	const selected = $derived(matchesSelectedValue && selectable);

	const slotOwner = {};

	useIsoLayoutEffect(
		() => {
			const shouldRun = hasRegistered && (virtualized || indexProp != null);
			if (!shouldRun) {
				return undefined;
			}

			const list = store.context.listRef.current;
			const currentIndex = index;
			list[currentIndex] = itemRef.current;
			claimSlot(list, currentIndex, slotOwner);

			return () => {
				if (releaseSlot(list, currentIndex, slotOwner)) {
					delete list[currentIndex];
				}
			};
		},
		() => [hasRegistered, index, indexProp, store],
	);

	useIsoLayoutEffect(
		() => {
			if (!hasRegistered || hasItems.current) {
				return undefined;
			}

			const visibleValues = store.context.valuesRef.current;
			const currentIndex = index;
			visibleValues[currentIndex] = itemValue;
			claimSlot(visibleValues, currentIndex, slotOwner);

			return () => {
				if (releaseSlot(visibleValues, currentIndex, slotOwner)) {
					delete visibleValues[currentIndex];
				}
			};
		},
		() => [hasRegistered, hasItems.current, index, itemValue, store],
	);

	useIsoLayoutEffect(
		() => {
			if (!hasRegistered || hasItems.current) {
				return;
			}

			// Runs while closed as well (the list can stay mounted via `keepMounted` or a
			// force-mount) so the index tracks the item's composite position, keeping features
			// like closed-trigger typeahead in sync when the rendered order changes.
			const selectedValue = store.state.selectedValue;

			let nextIndex = store.state.selectedIndex;
			if (store.state.selectionMode === 'multiple' && Array.isArray(selectedValue)) {
				nextIndex = resolveSelectedIndex(
					index,
					itemValue,
					store.context.valuesRef.current,
					selectedValue,
					isItemEqualToValue,
					nextIndex,
				);
			} else if (compareItemEquality(itemValue, selectedValue, isItemEqualToValue)) {
				nextIndex = index;
			}
			store.set('selectedIndex', nextIndex);
		},
		() => [hasRegistered, hasItems.current, store, index, itemValue, isItemEqualToValue],
	);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		focusableWhenDisabled: true,
		native: nativeButton,
		composite: true,
	}));

	const itemState: ComboboxItemState = $derived({
		disabled,
		selected,
		highlighted,
	});

	function commitSelection(nativeEvent: MouseEvent) {
		function selectItem() {
			store.context.handleSelection(nativeEvent, itemValue);
		}

		if (store.state.submitOnItemClick) {
			flushSync(selectItem);
			store.context.requestSubmit();
		} else {
			selectItem();
		}
	}

	const defaultProps = $derived({
		id,
		role: isRow ? 'gridcell' : 'option',
		'aria-selected': selectable ? selected : undefined,
		// Focusable items steal focus from the input upon mouseup.
		// Warn if the user renders a natively focusable element like `<button>`,
		// as it should be a `<div>` instead.
		tabindex: undefined,
		onpointerdowncapture(event: PointerEvent) {
			// The compat `mouseup` only fires for the primary pointer, so a non-primary
			// touch must not overwrite the shared ref — a mismatch would make the primary
			// pointer's release read as a drag-select and commit a second time after `click`.
			if (event.isPrimary) {
				store.context.pointerDownItemRef.current = event.currentTarget as Element;
			}
			event.preventDefault();
		},
		onmousedown(event: MouseEvent) {
			// iOS Safari can emit a synthetic mousedown for touch taps without a preceding
			// pointerdown. Prevent default here too so tapping an item does not blur the input.
			event.preventDefault();
		},
		onclick(event: MouseEvent) {
			if (disabled || readOnly) {
				return;
			}

			commitSelection(event);
		},
		onmouseup(event: MouseEvent) {
			const pointerStartedOnItem = store.context.pointerDownItemRef.current === event.currentTarget;
			store.context.pointerDownItemRef.current = null;

			if (disabled || readOnly || event.button !== 0 || pointerStartedOnItem || !highlighted) {
				return;
			}

			commitSelection(event);
		},
	});

	setComboboxItemContext({
		get selected() {
			return selected;
		},
		textRef,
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
