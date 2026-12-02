// Ported from mui/base-ui packages/react/src/combobox/root/utils/useFilteredItems.ts @ v1.9.0
// Svelte: returns the context's getter object; read `.filteredItems` where React reads the array.
import { useComboboxDerivedItemsContext } from '../ComboboxRootContext.js';

/**
 * Returns the internally filtered items.
 * Treat the result as read-only: it is internal state and may be a shared frozen array.
 */
export function useFilteredItems<T>(): { readonly filteredItems: T[] } {
	return useComboboxDerivedItemsContext() as { readonly filteredItems: T[] };
}
