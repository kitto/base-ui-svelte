// Svelte port of packages/react/src/combobox/chip/ComboboxChipContext.ts @ v1.9.0
// Svelte: `index` is a getter.
import { getContext, setContext } from 'svelte';

export interface ComboboxChipContext {
	readonly index: number;
}

const ComboboxChipContextKey = Symbol('ComboboxChipContext');

export function setComboboxChipContext(value: ComboboxChipContext) {
	setContext(ComboboxChipContextKey, value);
}

export function useComboboxChipContext() {
	const context = getContext<ComboboxChipContext | undefined>(ComboboxChipContextKey);
	if (!context) {
		throw new Error(
			'Base UI: ComboboxChipContext is missing. ComboboxChip parts must be placed within <Combobox.Chip>.',
		);
	}
	return context;
}
