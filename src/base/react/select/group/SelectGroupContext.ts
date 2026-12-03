// Svelte port of packages/react/src/select/group/SelectGroupContext.ts @ v1.9.0
// Svelte: `labelId` is a getter.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';

export interface SelectGroupContext {
	readonly labelId: string | undefined;
	setLabelId: Dispatch<SetStateAction<string | undefined>>;
}

const SelectGroupContextKey = Symbol('SelectGroupContext');

export function setSelectGroupContext(value: SelectGroupContext) {
	setContext(SelectGroupContextKey, value);
}

export function useSelectGroupContext() {
	const context = getContext<SelectGroupContext | undefined>(SelectGroupContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: SelectGroupContext is missing. SelectGroup parts must be placed within <Select.Group>.',
		);
	}
	return context;
}
