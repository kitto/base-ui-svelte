// Ported from mui/base-ui packages/react/src/otp-field/root/OTPFieldRoot.spec.tsx and
// input/OTPFieldInput.spec.tsx @ v1.9.0. JSX props become a call of the component's function type.
// Checked by `pnpm check`; never run. The `render` callback case is in OTPFieldInput.spec.svelte.
import { OTPField } from '../../src/index.js';
import type { OTPFieldRootProps } from '../../src/index.js';
import { REASONS } from '../../src/base/react/internals/reasons.js';
import { expectType } from './expectType.js';

declare const rootInternals: Parameters<typeof OTPField.Root>[0];
declare const inputInternals: Parameters<typeof OTPField.Input>[0];

type OTPFieldChangeHandler = NonNullable<OTPFieldRootProps['onValueChange']>;
type OTPFieldChangeDetails = Parameters<OTPFieldChangeHandler>[1];
type OTPFieldInvalidHandler = NonNullable<OTPFieldRootProps['onValueInvalid']>;
type OTPFieldInvalidDetails = Parameters<OTPFieldInvalidHandler>[1];
type OTPFieldCompleteHandler = NonNullable<OTPFieldRootProps['onValueComplete']>;
type OTPFieldCompleteDetails = Parameters<OTPFieldCompleteHandler>[1];

function assertOTPFieldChange(details: OTPFieldChangeDetails) {
	if (details.reason === REASONS.inputPaste) {
		const event: ClipboardEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.keyboard) {
		const event: KeyboardEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.inputChange) {
		const event: InputEvent | Event = details.event;
		void event;
	}

	if (details.reason === REASONS.inputClear) {
		const event: InputEvent | FocusEvent | Event = details.event;
		void event;
		// @ts-expect-error keyboard events are not emitted for input-clear
		const keyboardEvent: KeyboardEvent = details.event;
		void keyboardEvent;
	}
}

const handleOTPFieldChange: OTPFieldChangeHandler = (value, details) => {
	expectType<string, typeof value>(value);
	assertOTPFieldChange(details);
};

function assertOTPFieldInvalid(details: OTPFieldInvalidDetails) {
	if (details.reason === REASONS.inputPaste) {
		const event: ClipboardEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.inputChange) {
		const event: InputEvent | Event = details.event;
		void event;
	}
}

const handleOTPFieldInvalid: OTPFieldInvalidHandler = (value, details) => {
	expectType<string, typeof value>(value);
	assertOTPFieldInvalid(details);
};

function assertOTPFieldComplete(details: OTPFieldCompleteDetails) {
	if (details.reason === REASONS.inputPaste) {
		const event: ClipboardEvent = details.event;
		void event;
	}

	if (details.reason === REASONS.inputChange) {
		const event: InputEvent | Event = details.event;
		void event;
	}
}

const handleOTPFieldComplete: OTPFieldCompleteHandler = (value, details) => {
	expectType<string, typeof value>(value);
	assertOTPFieldComplete(details);
};

export function otpFieldEventNarrowing() {
	OTPField.Root(rootInternals, {
		length: 6,
		form: 'verification-form',
		mask: true,
		validationType: 'alphanumeric',
		normalizeValue: (value) => value.toUpperCase(),
		onValueChange: handleOTPFieldChange,
		onValueInvalid: handleOTPFieldInvalid,
		onValueComplete: handleOTPFieldComplete,
	});
}

export function requiresLength() {
	// @ts-expect-error - length is required
	OTPField.Root(rootInternals, {});
}

export function customInputModeWithCustomValidation() {
	OTPField.Root(rootInternals, { length: 6, validationType: 'none', inputMode: 'numeric' });
}

export function customInputModeWithBuiltInValidation() {
	OTPField.Root(rootInternals, { length: 6, validationType: 'numeric', inputMode: 'tel' });
}

export function normalizesValue() {
	OTPField.Root(rootInternals, {
		length: 6,
		validationType: 'alphanumeric',
		normalizeValue: (value) => value,
	});
}

export function removedSanitizeValue() {
	OTPField.Root(rootInternals, {
		length: 6,
		validationType: 'alphanumeric',
		// @ts-expect-error - sanitizeValue was renamed to normalizeValue
		sanitizeValue: (value: string) => value,
	});
}

export function noExplicitIndexSupport() {
	// @ts-expect-error - slot order is inferred from render order
	OTPField.Input(inputInternals, { index: 0 });
}
