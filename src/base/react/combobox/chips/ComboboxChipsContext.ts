// Svelte port of packages/react/src/combobox/chips/ComboboxChipsContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';

export interface ComboboxChipsContext {
	chipsRef: { current: Array<HTMLButtonElement | null> };
}

const ComboboxChipsContextKey = Symbol('ComboboxChipsContext');

export function setComboboxChipsContext(value: ComboboxChipsContext) {
	setContext(ComboboxChipsContextKey, value);
}

export function useComboboxChipsContext() {
	return getContext<ComboboxChipsContext | undefined>(ComboboxChipsContextKey);
}
