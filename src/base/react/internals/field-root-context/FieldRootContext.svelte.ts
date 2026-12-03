// Ported from mui/base-ui packages/react/src/internals/field-root-context/FieldRootContext.ts @ v1.9.0
// Svelte: `Field.Root` sets one object whose values are getters, so a part reads the field's
// current state through it. The setters and `validation` are stable.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import { EMPTY_OBJECT, NOOP } from '../../../utils/empty.js';
import { DEFAULT_FIELD_ROOT_STATE, DEFAULT_VALIDITY_STATE } from '../field-constants/constants.js';
import type { FieldValidityData, FieldRootState } from '../../field/root/FieldRoot.js';
import type { FormValidationMode } from '../../form/Form.js';
import type { UseFieldValidationReturnValue } from '../../field/root/useFieldValidation.svelte.js';
import type { HTMLProps } from '../types.js';
import type { FieldControlRegistration } from '../field-register-control/useFieldControlRegistration.svelte.js';

export interface FieldRootContext {
	readonly invalid: boolean | undefined;
	readonly name: string | undefined;
	readonly validityData: FieldValidityData;
	setValidityData: Dispatch<SetStateAction<FieldValidityData>>;
	readonly disabled: boolean | undefined;
	setTouched: Dispatch<SetStateAction<boolean>>;
	setDirty: Dispatch<SetStateAction<boolean>>;
	setFilled: Dispatch<SetStateAction<boolean>>;
	setFocused: Dispatch<SetStateAction<boolean>>;
	/**
	 * Identifies the control the focused state belongs to, so that disabling or unmounting a
	 * different control in the same field can't clear it. Written through `useSetFieldFocused`.
	 */
	focusOwnerRef: { current: unknown };
	readonly validationMode: FormValidationMode;
	shouldValidateOnChange: () => boolean;
	readonly state: FieldRootState;
	registerFieldControl: (
		source: symbol,
		registration: FieldControlRegistration | undefined,
	) => void;
	validation: UseFieldValidationReturnValue;
}

export const DEFAULT_FIELD_ROOT_CONTEXT: FieldRootContext = {
	invalid: undefined,
	name: undefined,
	validityData: {
		state: DEFAULT_VALIDITY_STATE,
		errors: [],
		error: '',
		value: '',
		initialValue: null,
	},
	setValidityData: NOOP,
	disabled: undefined,
	setTouched: NOOP,
	setDirty: NOOP,
	setFilled: NOOP,
	setFocused: NOOP,
	focusOwnerRef: { current: undefined },
	validationMode: 'onSubmit',
	shouldValidateOnChange: () => false,
	state: DEFAULT_FIELD_ROOT_STATE,
	registerFieldControl: NOOP,
	validation: {
		getValidationProps: (_disabled: boolean, props: HTMLProps = EMPTY_OBJECT) => props,
		inputRef: { current: null },
		registeredInputs: new Map(),
		registerInput: NOOP,
		getInputControl: () => null,
		commit: async () => {},
		change: NOOP,
	},
};

const FieldRootContextKey = Symbol('FieldRootContext');

export function setFieldRootContext(value: FieldRootContext) {
	setContext(FieldRootContextKey, value);
}

export function useFieldRootContext(optional = true): FieldRootContext {
	const context =
		getContext<FieldRootContext | undefined>(FieldRootContextKey) ?? DEFAULT_FIELD_ROOT_CONTEXT;

	if (context.setValidityData === NOOP && !optional) {
		throw new Error(
			'Base UI: FieldRootContext is missing. Field parts must be placed within <Field.Root>.',
		);
	}

	return context;
}
