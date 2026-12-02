// Ported from mui/base-ui packages/react/src/field/item/FieldItemContext.ts @ v1.9.0
// Svelte: `Field.Item` sets an object whose `disabled` is a getter.
import { getContext, setContext } from 'svelte';

export interface FieldItemContext {
	readonly disabled: boolean;
}

const DEFAULT_FIELD_ITEM_CONTEXT: FieldItemContext = { disabled: false };

const FieldItemContextKey = Symbol('FieldItemContext');

export function setFieldItemContext(value: FieldItemContext) {
	setContext(FieldItemContextKey, value);
}

export function useFieldItemContext(): FieldItemContext {
	return (
		getContext<FieldItemContext | undefined>(FieldItemContextKey) ?? DEFAULT_FIELD_ITEM_CONTEXT
	);
}
