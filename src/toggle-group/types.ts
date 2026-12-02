// Public types for ToggleGroup, following Base UI 1.9's `ToggleGroup.Props` and `ToggleGroup.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { Orientation } from '../base/react/internals/types.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';

/** Kept from base-ui-svelte; the same as Base UI's `Orientation`. */
export type ToggleGroupOrientation = Orientation;

export interface ToggleGroupState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * When `false` only one item in the group can be pressed. If any item in
	 * the group becomes pressed, the others will become unpressed.
	 * When `true` multiple items can be pressed.
	 * @default false
	 */
	multiple: boolean;
	/**
	 * The orientation of the toggle group.
	 */
	orientation: Orientation;
}

export type ToggleGroupChangeEventReason = typeof REASONS.none;

export type ToggleGroupChangeEventDetails = BaseUIChangeEventDetails<ToggleGroupChangeEventReason>;

export interface ToggleGroupProps<Value extends string = string>
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<ToggleGroupState, HTMLDivElement> {
	/**
	 * The pressed state of the toggle group represented by an array of
	 * the values of all pressed toggle buttons. Bindable.
	 * This is the controlled counterpart of `defaultValue`.
	 */
	value?: readonly Value[] | undefined;
	/**
	 * The pressed state of the toggle group represented by an array of
	 * the values of all pressed toggle buttons.
	 * This is the uncontrolled counterpart of `value`.
	 */
	defaultValue?: readonly Value[] | undefined;
	/**
	 * Callback fired when the pressed states of the toggle group changes.
	 */
	onValueChange?:
		| ((groupValue: Value[], eventDetails: ToggleGroupChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the toggle group should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item
	 * when the end of the list is reached while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	/**
	 * When `false` only one item in the group can be pressed. If any item in
	 * the group becomes pressed, the others will become unpressed.
	 * When `true` multiple items can be pressed.
	 * @default false
	 */
	multiple?: boolean | undefined;
	/**
	 * The group's content. Receives the group state and the pressed values, as in base-ui-svelte.
	 */
	children?: Snippet<[ToggleGroupState & { value: readonly Value[] }]> | undefined;
}
