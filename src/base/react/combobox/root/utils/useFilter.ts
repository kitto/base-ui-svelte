// Ported from mui/base-ui packages/react/src/combobox/root/utils/useFilter.ts @ v1.9.0
// Svelte: plain functions. React memoizes the returned filter by its inputs; a Svelte caller
// that needs a stable filter keeps the result in a `$derived`.
import { createCollatorItemFilter, createSingleSelectionCollatorFilter } from './index.js';
import { getFilter } from '../../../internals/filter.js';
import type { Filter, GetFilterParameters as UseFilterOptions } from '../../../internals/filter.js';

export type { Filter, UseFilterOptions };

/**
 * Matches items against a query using `Intl.Collator` for robust string matching.
 */
export const useCoreFilter = getFilter;

export interface UseComboboxFilterOptions extends UseFilterOptions {
	/**
	 * Whether the combobox is in multiple selection mode.
	 * @default false
	 */
	multiple?: boolean | undefined;
	/**
	 * The current value of the combobox, used to keep every item visible while the query still
	 * matches the selection.
	 */
	value?: any;
}

/**
 * Matches items against a query using `Intl.Collator` for robust string matching.
 */
export function useComboboxFilter(options: UseComboboxFilterOptions = {}): Filter {
	const { multiple = false, value, ...collatorOptions } = options;

	const coreFilter = getFilter(collatorOptions);

	const contains: Filter['contains'] = (
		item: any,
		query: string,
		itemToString?: (item: any) => string,
	) => {
		if (multiple) {
			return createCollatorItemFilter(coreFilter, itemToString)(item, query);
		}
		return createSingleSelectionCollatorFilter(coreFilter, itemToString, value)(item, query);
	};

	return { ...coreFilter, contains };
}
