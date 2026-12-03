// Public types for Field, following Base UI 1.9's `Field.*.Props` and `Field.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLInputAttributes, HTMLLabelAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type {
	FieldRootActions,
	FieldRootOwnProps,
	FieldRootState,
	FieldValidityData,
} from '../base/react/field/root/FieldRoot.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

export type { FieldRootActions, FieldRootState, FieldValidityData };

type ElementAttributes<El extends HTMLElement, Attrs = HTMLAttributes<El>> = Omit<
	Attrs,
	'class' | 'style' | 'children'
>;

export interface FieldRootProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, keyof FieldRootOwnProps>,
		FieldRootOwnProps,
		BaseUIComponentProps<FieldRootState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface FieldLabelState extends FieldRootState {}

export interface FieldLabelProps
	extends
		ElementAttributes<HTMLLabelElement, HTMLLabelAttributes>,
		BaseUIComponentProps<FieldLabelState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component renders a native `<label>` element when replacing it via the `render` prop.
	 * Set to `false` if the rendered element is not a label (for example, `<div>`).
	 *
	 * This is useful to avoid inheriting label behaviors on `<button>` controls (such as `<Select.Trigger>` and `<Combobox.Trigger>`), including avoiding `:hover` on the button when hovering the label, and preventing clicks on the label from firing on the button.
	 * @default true
	 */
	nativeLabel?: boolean | undefined;
}

export interface FieldControlState extends FieldRootState {}

export type FieldControlChangeEventReason = typeof REASONS.none;
export type FieldControlChangeEventDetails =
	BaseUIChangeEventDetails<FieldControlChangeEventReason>;

export interface FieldControlProps
	extends
		Omit<ElementAttributes<HTMLInputElement, HTMLInputAttributes>, 'value' | 'defaultValue'>,
		BaseUIComponentProps<FieldControlState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Callback fired when the `value` changes. Use when controlled.
	 */
	onValueChange?:
		| ((value: string, eventDetails: FieldControlChangeEventDetails) => void)
		| undefined;
	/** The value of the input. Use when controlled. Bindable. */
	value?: string | number | readonly string[] | null | undefined;
	/** The default value of the input. Use when uncontrolled. */
	defaultValue?: string | number | readonly string[] | null | undefined;
}

export interface FieldDescriptionState extends FieldRootState {}

export interface FieldDescriptionProps
	extends
		ElementAttributes<HTMLParagraphElement>,
		BaseUIComponentProps<FieldDescriptionState, HTMLParagraphElement> {
	children?: Snippet | undefined;
}

export interface FieldErrorState extends FieldRootState {
	transitionStatus: TransitionStatus;
}

export interface FieldErrorProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<FieldErrorState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Determines whether to show the error message according to the field's
	 * [ValidityState](https://developer.mozilla.org/en-US/docs/Web/API/ValidityState).
	 * Specifying `true` will always show the error message, and lets external libraries
	 * control the visibility.
	 */
	match?: boolean | keyof ValidityState | undefined;
}

export interface FieldItemState extends FieldRootState {}

export interface FieldItemProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<FieldItemState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the wrapped control should ignore user interaction.
	 * The `disabled` prop on `<Field.Root>` takes precedence over this.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface FieldValidityState extends Omit<FieldValidityData, 'state'> {
	validity: FieldValidityData['state'];
	transitionStatus: TransitionStatus;
}

export interface FieldValidityProps {
	/** Receives the field's validity state. */
	children: Snippet<[state: FieldValidityState]>;
}
