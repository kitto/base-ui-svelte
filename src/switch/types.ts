// Public types for Switch, following Base UI 1.9's `Switch.*.Props` and `Switch.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export interface SwitchRootState extends FieldRootState {
	/**
	 * Whether the switch is currently active.
	 */
	checked: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the user should be unable to activate or deactivate the switch.
	 */
	readOnly: boolean;
	/**
	 * Whether the user must activate the switch before submitting a form.
	 */
	required: boolean;
}

export type SwitchRootChangeEventReason = typeof REASONS.none;
export type SwitchRootChangeEventDetails = BaseUIChangeEventDetails<SwitchRootChangeEventReason>;

export interface SwitchRootProps
	extends
		Omit<ElementAttributes<HTMLElement>, 'id' | 'onchange'>,
		BaseUIComponentProps<SwitchRootState, HTMLElement> {
	/**
	 * The switch's content. Receives the switch state, as in base-ui-svelte.
	 */
	children?: Snippet<[SwitchRootState]> | undefined;
	/**
	 * The id of the hidden input element.
	 *
	 * When `nativeButton` is `true`, the id is applied to the root element.
	 */
	id?: string | undefined;
	/**
	 * Whether the switch is currently active. Bindable.
	 *
	 * To render an uncontrolled switch, use the `defaultChecked` prop instead.
	 */
	checked?: boolean | undefined;
	/**
	 * Whether the switch is initially active.
	 *
	 * To render a controlled switch, use the `checked` prop instead.
	 * @default false
	 */
	defaultChecked?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * A ref to access the hidden `<input>` element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the hidden input.
	 * Useful when the switch is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * Event handler called when the switch is activated or deactivated.
	 */
	onCheckedChange?:
		| ((checked: boolean, eventDetails: SwitchRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the user should be unable to activate or deactivate the switch.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the user must activate the switch before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * The value submitted with the form when the switch is on.
	 * By default, switch submits the "on" value, matching native checkbox behavior.
	 */
	value?: string | undefined;
	/**
	 * The value submitted with the form when the switch is off.
	 * By default, unchecked switches do not submit any value, matching native checkbox behavior.
	 */
	uncheckedValue?: string | undefined;
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `true` if the rendered element is a native button.
	 * @default false
	 */
	nativeButton?: boolean | undefined;
}

export interface SwitchThumbState extends SwitchRootState {}

export interface SwitchThumbProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<SwitchThumbState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte; the same as `SwitchRootState`. */
export type SwitchContext = SwitchRootState;
