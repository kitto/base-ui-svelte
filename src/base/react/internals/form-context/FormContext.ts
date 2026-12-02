// Ported from mui/base-ui packages/react/src/internals/form-context/FormContext.ts @ v1.9.0
// Svelte: `Form` sets one object whose `errors` and `validationMode` are getters.
import { getContext, setContext } from 'svelte';
import type { FieldValidityData } from '../../field/root/FieldRoot.js';
import { NOOP } from '../../../utils/empty.js';
import type { FormValidationMode } from '../../form/Form.js';

export type Errors = Record<string, string | string[]>;

export interface FormField {
	name: string | undefined;
	/**
	 * After this returns, the field registry entry reflects the latest synchronous
	 * validity verdict. Async validators do not block submit.
	 */
	validate: () => void;
	validityData: FieldValidityData;
	controlRef: { current: HTMLElement | null };
	getValue: () => unknown;
}

export interface FormContext {
	readonly errors: Errors;
	clearErrors: (name: string | undefined) => void;
	elementRef: { current: HTMLFormElement | null };
	formRef: {
		current: {
			fields: Map<string, FormField>;
		};
	};
	readonly validationMode: FormValidationMode;
	submitCountRef: { current: number };
}

const DEFAULT_FORM_CONTEXT: FormContext = {
	elementRef: { current: null },
	formRef: {
		current: {
			fields: new Map(),
		},
	},
	errors: {},
	clearErrors: NOOP,
	validationMode: 'onSubmit',
	submitCountRef: {
		current: 0,
	},
};

const FormContextKey = Symbol('FormContext');

export function setFormContext(value: FormContext) {
	setContext(FormContextKey, value);
}

export function useFormContext(): FormContext {
	return getContext<FormContext | undefined>(FormContextKey) ?? DEFAULT_FORM_CONTEXT;
}
