// Svelte port of packages/react/src/filter-dropdown/root/useFilterDropdownCloseQuery.ts @ v1.9.0
// Parameters come through a getter. Call during component init.
import { untrack } from 'svelte';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { createChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import { REASONS } from '../internals/reasons.js';
import type { FilterDropdownRootChangeEventDetails } from './FilterDropdownRootContext.svelte.js';

interface UseFilterDropdownCloseQueryParameters {
	open: boolean;
	mounted: boolean;
	value: string;
	onValueChange: (value: string, details: FilterDropdownRootChangeEventDetails) => void;
}

/**
 * Clears the committed value when a filter popup closes while retaining the displayed query and
 * filtered items until the exit transition completes. Returns a getter for the query.
 */
export function useFilterDropdownCloseQuery(
	getParameters: () => UseFilterDropdownCloseQueryParameters,
) {
	const parameters = $derived(getParameters());

	let closeQuery = $state<string | null>(null);
	let previousOpen = untrack(() => parameters.open);

	useIsoLayoutEffect(
		() => {
			const { open, mounted, value, onValueChange } = parameters;
			const wasOpen = previousOpen;
			previousOpen = open;
			if (wasOpen && !open && value !== '') {
				closeQuery = value;
				onValueChange('', createChangeEventDetails(REASONS.popupClose));
			} else if ((open || !mounted) && closeQuery !== null) {
				closeQuery = null;
			}
		},
		() => [parameters.open, parameters.mounted, parameters.value, closeQuery],
	);

	return () => (!parameters.open && closeQuery !== null ? closeQuery : parameters.value);
}
