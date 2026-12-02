// Svelte port of packages/react/src/combobox/group/ComboboxGroupContext.ts @ v1.9.0
// Svelte: `labelId` and `items` are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';

export interface ComboboxGroupContext {
	readonly labelId: string | undefined;
	setLabelId: Dispatch<SetStateAction<string | undefined>>;
	readonly items?: readonly any[] | undefined;
}

const ComboboxGroupContextKey = Symbol('ComboboxGroupContext');

export function setComboboxGroupContext(value: ComboboxGroupContext) {
	setContext(ComboboxGroupContextKey, value);
}

export function useComboboxGroupContext() {
	const context = getContext<ComboboxGroupContext | undefined>(ComboboxGroupContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: ComboboxGroupContext is missing. ComboboxGroup parts must be placed within <Combobox.Group>.',
		);
	}
	return context;
}
