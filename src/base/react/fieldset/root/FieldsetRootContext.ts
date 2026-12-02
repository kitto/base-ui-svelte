// Ported from mui/base-ui packages/react/src/fieldset/root/FieldsetRootContext.ts @ v1.9.0
// Svelte: `Fieldset.Root` sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';

export interface FieldsetRootContext {
	readonly legendId: string | undefined;
	setLegendId: Dispatch<SetStateAction<string | undefined>>;
	readonly disabled: boolean;
}

const FieldsetRootContextKey = Symbol('FieldsetRootContext');

export function setFieldsetRootContext(value: FieldsetRootContext) {
	setContext(FieldsetRootContextKey, value);
}

export function useFieldsetRootContext(optional: true): FieldsetRootContext | undefined;
export function useFieldsetRootContext(optional?: false): FieldsetRootContext;
export function useFieldsetRootContext(optional = false) {
	const context = getContext<FieldsetRootContext | undefined>(FieldsetRootContextKey);
	if (!context && !optional) {
		throw new Error(
			'Base UI: FieldsetRootContext is missing. Fieldset parts must be placed within <Fieldset.Root>.',
		);
	}
	return context;
}
