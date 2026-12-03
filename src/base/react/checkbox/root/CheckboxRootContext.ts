// Ported from mui/base-ui packages/react/src/checkbox/root/CheckboxRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { CheckboxRootState } from '../../../../checkbox/types.js';

export type CheckboxRootContext = CheckboxRootState;

const CheckboxRootContextKey = Symbol('CheckboxRootContext');

export function setCheckboxRootContext(value: CheckboxRootContext) {
	setContext(CheckboxRootContextKey, value);
}

export function useCheckboxRootContext() {
	const context = getContext<CheckboxRootContext | undefined>(CheckboxRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: CheckboxRootContext is missing. Checkbox parts must be placed within <Checkbox.Root>.',
		);
	}

	return context;
}
