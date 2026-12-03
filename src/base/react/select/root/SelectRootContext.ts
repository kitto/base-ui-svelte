// Svelte port of packages/react/src/select/root/SelectRootContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';
import type { FloatingRootContext } from '../../floating-ui-react/types.js';
import type { SelectStore } from '../store.js';

const SelectRootContextKey = Symbol('SelectRootContext');
const SelectFloatingContextKey = Symbol('SelectFloatingContext');

export function setSelectRootContext(store: SelectStore) {
	setContext(SelectRootContextKey, store);
}

export function setSelectFloatingContext(context: FloatingRootContext) {
	setContext(SelectFloatingContextKey, context);
}

export function useSelectRootContext() {
	const store = getContext<SelectStore | undefined>(SelectRootContextKey);
	if (store === undefined) {
		throw new Error(
			'Base UI: SelectRootContext is missing. Select parts must be placed within <Select.Root>.',
		);
	}
	return store;
}

export function useSelectFloatingContext() {
	const context = getContext<FloatingRootContext | undefined>(SelectFloatingContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: SelectFloatingContext is missing. Select parts must be placed within <Select.Root>.',
		);
	}
	return context;
}
