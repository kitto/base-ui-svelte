// Public types for CheckboxGroup, following Base UI 1.9's `CheckboxGroup.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';

export interface CheckboxGroupState extends FieldRootState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
}

export type CheckboxGroupChangeEventReason = typeof REASONS.none;
export type CheckboxGroupChangeEventDetails =
	BaseUIChangeEventDetails<CheckboxGroupChangeEventReason>;

export interface CheckboxGroupProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<CheckboxGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Names of the checkboxes in the group that should be ticked. Bindable.
	 *
	 * To render an uncontrolled checkbox group, use the `defaultValue` prop instead.
	 */
	value?: string[] | undefined;
	/**
	 * Names of the checkboxes in the group that should be initially ticked.
	 *
	 * To render a controlled checkbox group, use the `value` prop instead.
	 */
	defaultValue?: string[] | undefined;
	/**
	 * Event handler called when a checkbox in the group is ticked or unticked.
	 * Provides the new value as an argument.
	 */
	onValueChange?:
		| ((value: string[], eventDetails: CheckboxGroupChangeEventDetails) => void)
		| undefined;
	/**
	 * Names of all checkboxes in the group. Use this when creating a parent checkbox.
	 */
	allValues?: string[] | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}
