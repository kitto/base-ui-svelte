// Public types for NumberField, following Base UI 1.9's `NumberField.*.Props` and `NumberField.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { NativeButtonProps } from '../base/react/internals/types.js';
import type {
	BaseUIChangeEventDetails,
	BaseUIGenericEventDetails,
} from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { ChangeEventCustomProperties } from '../base/react/number-field/utils/types.js';

type ElementAttributes<El extends HTMLElement, Attrs = HTMLAttributes<El>> = Omit<
	Attrs,
	'class' | 'style' | 'children'
>;

export interface NumberFieldRootState extends FieldRootState {
	/**
	 * The raw numeric value of the field.
	 */
	value: number | null;
	/**
	 * The formatted string value presented in the input element.
	 */
	inputValue: string;
	/**
	 * Whether the user must enter a value before submitting a form.
	 */
	required: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the user should be unable to change the field value.
	 */
	readOnly: boolean;
	/**
	 * Whether the user is currently scrubbing the field.
	 */
	scrubbing: boolean;
}

export type NumberFieldRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.inputBlur
	| typeof REASONS.inputPaste
	| typeof REASONS.keyboard
	| typeof REASONS.incrementPress
	| typeof REASONS.decrementPress
	| typeof REASONS.wheel
	| typeof REASONS.scrub
	| typeof REASONS.none;
export type NumberFieldRootChangeEventDetails = BaseUIChangeEventDetails<
	NumberFieldRootChangeEventReason,
	ChangeEventCustomProperties
>;

// `none` is kept for consistency with other components even though the number field never
// commits with it.
export type NumberFieldRootCommitEventReason =
	| typeof REASONS.inputBlur
	| typeof REASONS.inputClear
	| typeof REASONS.keyboard
	| typeof REASONS.incrementPress
	| typeof REASONS.decrementPress
	| typeof REASONS.wheel
	| typeof REASONS.scrub
	| typeof REASONS.none;
export type NumberFieldRootCommitEventDetails =
	BaseUIGenericEventDetails<NumberFieldRootCommitEventReason>;

export interface NumberFieldRootProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'id' | 'onchange'>,
		BaseUIComponentProps<NumberFieldRootState, HTMLDivElement> {
	/**
	 * The id of the input element.
	 */
	id?: string | undefined;
	/**
	 * The minimum value of the input element.
	 */
	min?: number | undefined;
	/**
	 * The maximum value of the input element.
	 */
	max?: number | undefined;
	/**
	 * When true, direct text entry may be outside the `min`/`max` range without clamping,
	 * so native range underflow/overflow validation can occur.
	 * Step-based interactions (keyboard arrows, buttons, wheel, scrub) still clamp.
	 * @default false
	 */
	allowOutOfRange?: boolean | undefined;
	/**
	 * The small step value of the input element when incrementing while the alt key is held.
	 * Snaps to multiples of this value when `snapOnStep` is enabled.
	 * @default 0.1
	 */
	smallStep?: number | undefined;
	/**
	 * Amount to increment and decrement with the buttons and arrow keys, or to scrub with pointer movement in the scrub area.
	 * To always enable step validation on form submission, specify the `min` prop explicitly in conjunction with this prop.
	 * Specify `step="any"` to always disable step validation; interactive stepping then uses a base amount of `1`, while the alt and shift keys still step by `smallStep` and `largeStep`.
	 * @default 1
	 */
	step?: number | 'any' | undefined;
	/**
	 * The large step value of the input element when incrementing while the shift key is held.
	 * Snaps to multiples of this value when `snapOnStep` is enabled.
	 * @default 10
	 */
	largeStep?: number | undefined;
	/**
	 * Whether the user must enter a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user should be unable to change the field value.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the hidden input.
	 * Useful when the number field is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * The raw numeric value of the field. Bindable.
	 */
	value?: number | null | undefined;
	/**
	 * The uncontrolled value of the field when it's initially rendered.
	 *
	 * To render a controlled number field, use the `value` prop instead.
	 */
	defaultValue?: number | null | undefined;
	/**
	 * Whether to allow the user to scrub the input value with the mouse wheel while focused and
	 * hovering over the input.
	 * @default false
	 */
	allowWheelScrub?: boolean | undefined;
	/**
	 * Whether the value should snap to the nearest step when incrementing or decrementing.
	 * @default false
	 */
	snapOnStep?: boolean | undefined;
	/**
	 * Options to format the input value.
	 */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * Callback fired when the number value changes.
	 *
	 * The `eventDetails.reason` indicates what triggered the change:
	 * - `'input-change'` for parseable typing or programmatic text updates
	 * - `'input-clear'` when the field becomes empty
	 * - `'input-blur'` when formatting (and clamping, if enabled) occurs on blur
	 * - `'input-paste'` for paste interactions
	 * - `'keyboard'` for arrow-key/Home/End stepping (typing digits uses `'input-change'`/`'input-clear'`)
	 * - `'increment-press'` / `'decrement-press'` for button presses on the increment and decrement controls
	 * - `'wheel'` for wheel-based scrubbing
	 * - `'scrub'` for scrub area drags
	 */
	onValueChange?:
		| ((value: number | null, eventDetails: NumberFieldRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Callback function that is fired when the value is committed.
	 * It runs later than `onValueChange`, when:
	 * - The input is blurred after typing a value.
	 * - The pointer is released after scrubbing or pressing the increment/decrement buttons.
	 *
	 * It runs simultaneously with `onValueChange` when interacting with the keyboard or the
	 * mouse wheel.
	 *
	 * **Warning**: This is a generic event not a change event.
	 */
	onValueCommitted?:
		| ((value: number | null, eventDetails: NumberFieldRootCommitEventDetails) => void)
		| undefined;
	/**
	 * The locale of the input element.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * A ref to access the hidden input element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * The field's content. Receives the root state.
	 */
	children?: Snippet<[NumberFieldRootState]> | undefined;
}

/** The root context type. Kept from base-ui-svelte. */
export type { NumberFieldRootContext as NumberFieldContext } from '../base/react/number-field/root/NumberFieldRootContext.js';

export interface NumberFieldGroupState extends NumberFieldRootState {}

export interface NumberFieldGroupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NumberFieldGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface NumberFieldInputState extends NumberFieldRootState {}

export interface NumberFieldInputProps
	extends
		Omit<
			ElementAttributes<HTMLInputElement, HTMLInputAttributes>,
			'value' | 'type' | 'disabled' | 'readonly' | 'required'
		>,
		BaseUIComponentProps<NumberFieldInputState, HTMLInputElement> {
	/**
	 * A user-friendly description of the input's role for assistive tech. This is a role
	 * description, not an accessible name — use `Field.Label` or `aria-label` to name the control.
	 * @default 'Number field'
	 */
	'aria-roledescription'?: string | undefined | null;
	children?: Snippet | undefined;
}

export interface NumberFieldIncrementState extends NumberFieldRootState {}

export interface NumberFieldIncrementProps
	extends
		Omit<ElementAttributes<HTMLButtonElement, HTMLButtonAttributes>, 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<NumberFieldIncrementState, HTMLButtonElement> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface NumberFieldDecrementState extends NumberFieldRootState {}

export interface NumberFieldDecrementProps
	extends
		Omit<ElementAttributes<HTMLButtonElement, HTMLButtonAttributes>, 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<NumberFieldDecrementState, HTMLButtonElement> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface NumberFieldScrubAreaState extends NumberFieldRootState {}

export interface NumberFieldScrubAreaProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<NumberFieldScrubAreaState, HTMLSpanElement> {
	/**
	 * Cursor movement direction in the scrub area.
	 * @default 'horizontal'
	 */
	direction?: 'horizontal' | 'vertical' | undefined;
	/**
	 * Determines how many pixels the cursor must move before the value changes.
	 * A higher value will make scrubbing less sensitive.
	 * @default 2
	 */
	pixelSensitivity?: number | undefined;
	/**
	 * If specified, determines the distance that the cursor may move from the center
	 * of the scrub area before it will loop back around.
	 */
	teleportDistance?: number | undefined;
	children?: Snippet | undefined;
}

export interface NumberFieldScrubAreaCursorState extends NumberFieldRootState {}

export interface NumberFieldScrubAreaCursorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<NumberFieldScrubAreaCursorState, HTMLSpanElement> {
	children?: Snippet | undefined;
}
