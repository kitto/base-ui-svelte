// Public types for RadioGroup, following Base UI 1.9's `RadioGroup.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';

export interface RadioGroupState extends FieldRootState {
	/**
	 * Whether the user should be unable to select a different radio button in the group.
	 */
	readOnly: boolean;
	/**
	 * Whether the user must tick a radio button within the group before submitting a form.
	 */
	required: boolean;
}

export type RadioGroupChangeEventReason = typeof REASONS.none;
export type RadioGroupChangeEventDetails = BaseUIChangeEventDetails<RadioGroupChangeEventReason>;

export interface RadioGroupProps<Value = any>
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<RadioGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user should be unable to select a different radio button in the group.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the user must choose a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the radio inputs.
	 * Useful when the radio group is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * The controlled value of the radio item that should be currently selected. Bindable.
	 *
	 * To render an uncontrolled radio group, use the `defaultValue` prop instead.
	 */
	value?: Value | undefined;
	/**
	 * The uncontrolled value of the radio button that should be initially selected.
	 *
	 * To render a controlled radio group, use the `value` prop instead.
	 */
	defaultValue?: Value | undefined;
	/**
	 * Callback fired when the value changes.
	 */
	onValueChange?: ((value: Value, eventDetails: RadioGroupChangeEventDetails) => void) | undefined;
	/**
	 * A ref to access the hidden input element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
}
