// Ported from mui/base-ui packages/react/src/form/Form.tsx @ v1.9.0 (types and helpers).
// The component is src/form/form-root.svelte.
import type { BaseUIGenericEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../internals/reasons.js';
import type { Errors } from '../internals/form-context/FormContext.js';

export type FormSubmitEventReason = typeof REASONS.none;
export type FormSubmitEventDetails = BaseUIGenericEventDetails<FormSubmitEventReason>;

export type FormValidationMode = 'onSubmit' | 'onBlur' | 'onChange';

export interface FormActions {
	validate: (fieldName?: string | undefined) => void;
}

export interface FormState {}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FormValues<V extends Record<string, any> = Record<string, any>> = V;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface FormOwnProps<V extends Record<string, any> = Record<string, any>> {
	/**
	 * Determines when the form should be validated.
	 * The `validationMode` prop on `<Field.Root>` takes precedence over this.
	 *
	 * - `onSubmit` (default): validates the field when the form is submitted, afterwards fields will re-validate on change.
	 * - `onBlur`: validates a field when it loses focus.
	 * - `onChange`: validates the field on every change to its value.
	 *
	 * @default 'onSubmit'
	 */
	validationMode?: FormValidationMode | undefined;
	/**
	 * Validation errors returned externally, typically after submission by a server or a form action.
	 * This should be an object where keys correspond to the `name` attribute on `<Field.Root>`,
	 * and values correspond to error(s) related to that field.
	 */
	errors?: Errors | undefined;
	/**
	 * Event handler called when the form is submitted.
	 * `preventDefault()` is called on the native submit event when used.
	 */
	onFormSubmit?: ((formValues: V, eventDetails: FormSubmitEventDetails) => void) | undefined;
	/**
	 * A ref to imperative actions.
	 * - `validate`: Validates all fields when called. Optionally pass a field name to validate a single field.
	 */
	actionsRef?: { current: FormActions | null } | undefined;
}

/* eslint-disable no-bitwise */
export function comesBeforeInSameTree(element: Node, reference: Node) {
	const position = element.compareDocumentPosition(reference);
	return (
		(position & Node.DOCUMENT_POSITION_DISCONNECTED) === 0 &&
		(position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
	);
}
