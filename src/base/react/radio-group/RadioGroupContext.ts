// Ported from mui/base-ui packages/react/src/radio-group/RadioGroupContext.ts @ v1.9.0
// Svelte: the group sets an object whose changing values are getters.
import { getContext, setContext } from 'svelte';
import type { UseFieldValidationReturnValue } from '../field/root/useFieldValidation.svelte.js';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { BaseUIEventReasons } from '../internals/reasons.js';

export interface RadioGroupContext<Value> {
	readonly disabled: boolean | undefined;
	readonly readOnly: boolean | undefined;
	readonly required: boolean | undefined;
	readonly form: string | undefined;
	readonly name: string | undefined;
	readonly checkedValue: Value | undefined;
	setCheckedValue: (
		value: Value,
		eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
	) => void;
	readonly touched: boolean;
	setTouched: (touched: boolean) => void;
	validation?: UseFieldValidationReturnValue | undefined;
	registerInputRef: (element: HTMLInputElement | null) => (() => void) | undefined;
}

const RadioGroupContextKey = Symbol('RadioGroupContext');

export function setRadioGroupContext<Value>(value: RadioGroupContext<Value>) {
	setContext(RadioGroupContextKey, value);
}

export function useRadioGroupContext<Value = any>() {
	return getContext<RadioGroupContext<Value> | undefined>(RadioGroupContextKey);
}
