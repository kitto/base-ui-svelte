// Ported from mui/base-ui packages/react/src/checkbox-group/CheckboxGroupContext.ts @ v1.9.0
// Svelte: the group sets an object whose changing values are getters.
import { getContext, setContext } from 'svelte';
import type { UseFieldValidationReturnValue } from '../field/root/useFieldValidation.svelte.js';
import type { UseCheckboxGroupParentReturnValue } from './useCheckboxGroupParent.svelte.js';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { BaseUIEventReasons } from '../internals/reasons.js';
import type { LabelableContext } from '../internals/labelable-provider/LabelableContext.js';

export interface CheckboxGroupContext {
	readonly value: string[];
	setValue: (
		value: string[],
		eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
	) => void;
	readonly allValues: string[] | undefined;
	parent: UseCheckboxGroupParentReturnValue;
	readonly disabled: boolean;
	validation: UseFieldValidationReturnValue;
	/**
	 * `registerControlId` of the labelable scope the group renders in. A checkbox seeing the same
	 * function shares that scope, so the group, not the checkbox, is the field's control.
	 */
	registerControlId: LabelableContext['registerControlId'];
}

const CheckboxGroupContextKey = Symbol('CheckboxGroupContext');

export function setCheckboxGroupContext(value: CheckboxGroupContext) {
	setContext(CheckboxGroupContextKey, value);
}

export function useCheckboxGroupContext() {
	return getContext<CheckboxGroupContext | undefined>(CheckboxGroupContextKey);
}
