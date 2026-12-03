// Ported from mui/base-ui packages/react/src/combobox/utils/parts.ts @ v1.9.0
// Svelte: the `use*` helpers return getters; call them inside `$derived`.
import { useComboboxDerivedItemsContext } from '../root/ComboboxRootContext.js';
import type { ComboboxStore } from '../store.js';
import type { Side } from '../../internals/useAnchorPositioning.svelte.js';

export function usePopupSide(store: ComboboxStore): () => Side | null {
	return () => {
		const mounted = store.useState('mounted');
		const popupSide = store.useState('popupSide');
		const positionerElement = store.useState('positionerElement');

		return mounted && positionerElement ? popupSide : null;
	};
}

export function useListEmpty(): () => boolean {
	const derivedItems = useComboboxDerivedItemsContext();
	return () => derivedItems.filteredItems.length === 0;
}

export function getChipNavigationKeys(direction: 'ltr' | 'rtl') {
	return direction === 'rtl'
		? (['ArrowRight', 'ArrowLeft'] as const)
		: (['ArrowLeft', 'ArrowRight'] as const);
}

/**
 * The index of the chip to focus after removing the chip at `index`, or `undefined` when no chip
 * remains.
 */
export function getIndexAfterChipRemoval(index: number, chipCount: number) {
	const nextIndex = index >= chipCount - 1 ? chipCount - 2 : index;
	return nextIndex >= 0 ? nextIndex : undefined;
}

/**
 * Clicks the highlighted item, recording the keyboard event that caused the click so the
 * selection reports it.
 */
export function clickHighlightedItem(
	store: ComboboxStore,
	activeIndex: number,
	nativeEvent: KeyboardEvent,
) {
	const listItem = store.context.listRef.current[activeIndex];

	if (listItem) {
		store.context.selectionEventRef.current = nativeEvent;
		listItem.click();
		store.context.selectionEventRef.current = null;
	}
}
