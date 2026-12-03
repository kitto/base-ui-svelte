// Public types for Form, following Base UI 1.9's `Form.Props` and `Form.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLFormAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type {
	FormActions,
	FormOwnProps,
	FormState,
	FormSubmitEventDetails,
	FormSubmitEventReason,
	FormValidationMode,
	FormValues,
} from '../base/react/form/Form.js';

export type {
	FormActions,
	FormState,
	FormSubmitEventDetails,
	FormSubmitEventReason,
	FormValidationMode,
	FormValues,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface FormProps<V extends Record<string, any> = Record<string, any>>
	extends
		Omit<HTMLFormAttributes, 'class' | 'style' | 'children'>,
		FormOwnProps<V>,
		BaseUIComponentProps<FormState, HTMLFormElement> {
	children?: Snippet | undefined;
}
