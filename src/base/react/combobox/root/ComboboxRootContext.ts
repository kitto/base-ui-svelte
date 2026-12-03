// Svelte port of packages/react/src/combobox/root/ComboboxRootContext.tsx @ v1.9.0
// Contexts that change after init (derived items, has-items, input value) hold objects with
// getters, so readers follow the root's updates as React readers re-render.
import { getContext, setContext } from 'svelte';
import type { FloatingRootContext } from '../../floating-ui-react/types.js';
import type { ComboboxStore } from '../store.js';

export interface ComboboxDerivedItemsContext {
	readonly query: string;
	readonly hasItems: boolean;
	readonly filteredItems: any[];
	/**
	 * `filteredItems` flattened across groups and projected to selection values. Identical to the
	 * items themselves unless `items` is a `createItems()` collection.
	 */
	readonly flatFilteredValues: any[];
}

const ComboboxRootContextKey = Symbol('ComboboxRootContext');
const ComboboxFloatingContextKey = Symbol('ComboboxFloatingContext');
const ComboboxDerivedItemsContextKey = Symbol('ComboboxDerivedItemsContext');
const ComboboxHasItemsContextKey = Symbol('ComboboxHasItemsContext');
// `inputValue` can't be placed in the store.
// https://github.com/mui/base-ui/issues/2703
const ComboboxInputValueContextKey = Symbol('ComboboxInputValueContext');

export function setComboboxRootContext(store: ComboboxStore | undefined) {
	setContext(ComboboxRootContextKey, store);
}

export function setComboboxFloatingContext(context: FloatingRootContext | undefined) {
	setContext(ComboboxFloatingContextKey, context);
}

export function setComboboxDerivedItemsContext(context: ComboboxDerivedItemsContext | undefined) {
	setContext(ComboboxDerivedItemsContextKey, context);
}

export function setComboboxHasItemsContext(context: { readonly current: boolean }) {
	setContext(ComboboxHasItemsContextKey, context);
}

export function setComboboxInputValueContext(context: {
	readonly current: string | number | readonly string[] | undefined | null;
}) {
	setContext(ComboboxInputValueContextKey, context);
}

export function useComboboxRootContext() {
	const context = getContext<ComboboxStore | undefined>(ComboboxRootContextKey);
	if (!context) {
		throw new Error(
			'Base UI: ComboboxRootContext is missing. Combobox parts must be placed within <Combobox.Root>.',
		);
	}
	return context;
}

/** Svelte: the optional form, for parts shared with Autocomplete that check for a root. */
export function useOptionalComboboxRootContext() {
	return getContext<ComboboxStore | undefined>(ComboboxRootContextKey);
}

export function useComboboxFloatingContext() {
	const context = getContext<FloatingRootContext | undefined>(ComboboxFloatingContextKey);
	if (!context) {
		throw new Error(
			'Base UI: ComboboxFloatingContext is missing. Combobox parts must be placed within <Combobox.Root>.',
		);
	}
	return context;
}

export function useComboboxDerivedItemsContext() {
	const context = getContext<ComboboxDerivedItemsContext | undefined>(
		ComboboxDerivedItemsContextKey,
	);
	if (!context) {
		throw new Error(
			'Base UI: ComboboxItemsContext is missing. Combobox parts must be placed within <Combobox.Root>.',
		);
	}
	return context;
}

/** Returns a getter object; read `.current` where React reads the context value. */
export function useComboboxInputValueContext(): {
	readonly current: string | number | readonly string[] | undefined | null;
} {
	return (
		getContext<{ readonly current: string | number | readonly string[] | undefined | null }>(
			ComboboxInputValueContextKey,
		) ?? { current: '' }
	);
}

/** Returns a getter object; read `.current` where React reads the context value. */
export function useComboboxHasItemsContext(): { readonly current: boolean } {
	return (
		getContext<{ readonly current: boolean }>(ComboboxHasItemsContextKey) ?? { current: false }
	);
}
