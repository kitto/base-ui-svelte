// Svelte port of packages/react/src/combobox/item/ComboboxItemContext.ts @ v1.9.0
// Svelte: `selected` is a getter.
import { getContext, setContext } from 'svelte';

export interface ComboboxItemContext {
	readonly selected: boolean;
	textRef: { current: HTMLElement | null };
}

const ComboboxItemContextKey = Symbol('ComboboxItemContext');

export function setComboboxItemContext(value: ComboboxItemContext) {
	setContext(ComboboxItemContextKey, value);
}

export function useComboboxItemContext() {
	const context = getContext<ComboboxItemContext | undefined>(ComboboxItemContextKey);
	if (!context) {
		throw new Error(
			'Base UI: ComboboxItemContext is missing. ComboboxItem parts must be placed within <Combobox.Item>.',
		);
	}
	return context;
}
