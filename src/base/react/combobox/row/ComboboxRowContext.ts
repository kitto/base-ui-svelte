// Svelte port of packages/react/src/combobox/row/ComboboxRowContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';

const ComboboxRowContextKey = Symbol('ComboboxRowContext');

export function setComboboxRowContext(value: boolean) {
	setContext(ComboboxRowContextKey, value);
}

export function useComboboxRowContext() {
	return getContext<boolean | undefined>(ComboboxRowContextKey) ?? false;
}
