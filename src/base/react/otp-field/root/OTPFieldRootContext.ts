// Svelte port of packages/react/src/otp-field/root/OTPFieldRootContext.ts @ v1.9.0
// Svelte: the context object exposes reactive values through getters, and React's state setters
// are plain functions.
import { getContext, setContext } from 'svelte';
import type { HTMLInputAttributes } from 'svelte/elements';
import type {
	OTPFieldInputState,
	OTPFieldRootChangeEventDetails,
	OTPFieldRootInvalidEventDetails,
	OTPFieldRootState,
	OTPFieldRootValidationType,
} from '../../../../otp-field/types.js';

export interface OTPFieldRootContext {
	readonly activeIndex: number;
	readonly autoComplete: HTMLInputAttributes['autocomplete'] | undefined;
	readonly disabled: boolean;
	readonly form: string | undefined;
	focusInput: (index: number) => void;
	queueFocusInput: (index: number, value: string) => void;
	getInputId: (index: number) => string | undefined;
	handleInputBlur: (event: FocusEvent) => void;
	handleInputFocus: (index: number, event: FocusEvent) => void;
	readonly inputMode: HTMLInputAttributes['inputmode'] | undefined;
	readonly inputAriaLabelledBy: string | undefined;
	readonly invalid: boolean | undefined;
	readonly length: number;
	readonly mask: boolean;
	readonly pattern: string | undefined;
	reportValueInvalid: (value: string, details: OTPFieldRootInvalidEventDetails) => void;
	readonly readOnly: boolean;
	readonly required: boolean;
	readonly normalizeValue: ((value: string) => string) | undefined;
	setFocused: (focused: boolean) => void;
	setValue: (value: string, details: OTPFieldRootChangeEventDetails) => string | null;
	readonly state: OTPFieldRootState;
	readonly validationType: OTPFieldRootValidationType;
	readonly value: string;
}

const OTPFieldRootContextKey = Symbol('OTPFieldRootContext');

export function setOTPFieldRootContext(value: OTPFieldRootContext) {
	setContext(OTPFieldRootContextKey, value);
}

export function useOTPFieldRootContext() {
	const context = getContext<OTPFieldRootContext | undefined>(OTPFieldRootContextKey);

	if (context === undefined) {
		throw new Error(
			'Base UI: OTPFieldRootContext is missing. OTPField parts must be placed within <OTPField.Root>.',
		);
	}

	return context;
}

export function getOTPFieldInputState(
	state: OTPFieldRootState,
	value: string,
	index: number,
): OTPFieldInputState {
	return {
		...state,
		value,
		index,
		filled: value !== '',
	};
}
