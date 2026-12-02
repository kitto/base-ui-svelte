// Public types for Checkbox, following Base UI 1.9's `Checkbox.*.Props` and `Checkbox.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

type ElementAttributes<El extends HTMLElement, Attrs = HTMLAttributes<El>> = Omit<
	Attrs,
	'class' | 'style' | 'children'
>;

export interface CheckboxRootState extends FieldRootState {
	/**
	 * Whether the checkbox is currently ticked.
	 */
	checked: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the user should be unable to tick or untick the checkbox.
	 */
	readOnly: boolean;
	/**
	 * Whether the user must tick the checkbox before submitting a form.
	 */
	required: boolean;
	/**
	 * Whether the checkbox is in a mixed state: neither ticked, nor unticked.
	 */
	indeterminate: boolean;
}

export type CheckboxRootChangeEventReason = typeof REASONS.none;
export type CheckboxRootChangeEventDetails =
	BaseUIChangeEventDetails<CheckboxRootChangeEventReason>;

export interface CheckboxRootProps
	extends
		Omit<ElementAttributes<HTMLElement>, 'id' | 'onchange'>,
		BaseUIComponentProps<CheckboxRootState, HTMLElement> {
	/**
	 * The checkbox's content. Receives the checkbox state, as in base-ui-svelte.
	 */
	children?: Snippet<[CheckboxRootState]> | undefined;
	/**
	 * The id of the input element.
	 */
	id?: string | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 * @default undefined
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the hidden input.
	 * Useful when the checkbox is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * Whether the checkbox is currently ticked. Bindable.
	 *
	 * To render an uncontrolled checkbox, use the `defaultChecked` prop instead.
	 * @default undefined
	 */
	checked?: boolean | undefined;
	/**
	 * Whether the checkbox is initially ticked.
	 *
	 * To render a controlled checkbox, use the `checked` prop instead.
	 * @default false
	 */
	defaultChecked?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Event handler called when the checkbox is ticked or unticked.
	 */
	onCheckedChange?:
		| ((checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the user should be unable to tick or untick the checkbox.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the user must tick the checkbox before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the checkbox is in a mixed state: neither ticked, nor unticked.
	 * @default false
	 */
	indeterminate?: boolean | undefined;
	/**
	 * A ref to access the hidden `<input>` element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Whether the checkbox controls a group of child checkboxes.
	 *
	 * Must be used in a [Checkbox Group](https://base-ui.com/react/components/checkbox-group).
	 * @default false
	 */
	parent?: boolean | undefined;
	/**
	 * The value submitted with the form when the checkbox is unchecked.
	 * By default, unchecked checkboxes do not submit any value, matching native checkbox behavior.
	 */
	uncheckedValue?: string | undefined;
	/**
	 * The checkbox's value. Identifies it within a [Checkbox Group](https://base-ui.com/react/components/checkbox-group), falling back to `name` when omitted.
	 * When submitting a form, a checked box submits `value`; with no `value`, it submits the native "on".
	 */
	value?: string | undefined;
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `true` if the rendered element is a native button.
	 * @default false
	 */
	nativeButton?: boolean | undefined;
}

export interface CheckboxIndicatorState extends CheckboxRootState {
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface CheckboxIndicatorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<CheckboxIndicatorState, HTMLSpanElement> {
	children?: Snippet | undefined;
	/**
	 * Whether to keep the element in the DOM when the checkbox is not checked.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}
