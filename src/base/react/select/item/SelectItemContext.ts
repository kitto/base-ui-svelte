// Svelte port of packages/react/src/select/item/SelectItemContext.ts @ v1.9.0
// Svelte: the reactive fields are getters.
import { getContext, setContext } from 'svelte';
import type * as React from '../../../shims/react.js';

export interface SelectItemContext {
	readonly selected: boolean;
	readonly index: number;
	textRef: React.RefObject<HTMLElement | null>;
	readonly selectedByFocus: boolean;
}

const SelectItemContextKey = Symbol('SelectItemContext');

export function setSelectItemContext(value: SelectItemContext) {
	setContext(SelectItemContextKey, value);
}

export function useSelectItemContext() {
	const context = getContext<SelectItemContext | undefined>(SelectItemContextKey);
	if (!context) {
		throw new Error(
			'Base UI: SelectItemContext is missing. SelectItem parts must be placed within <Select.Item>.',
		);
	}
	return context;
}
