// Public types for Toggle, following Base UI 1.9's `Toggle.Props` and `Toggle.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { NativeButtonProps } from '../base/react/internals/types.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';

export interface ToggleState {
	/**
	 * Whether the toggle is currently pressed.
	 */
	pressed: boolean;
	/**
	 * Whether the toggle should ignore user interaction.
	 */
	disabled: boolean;
}

export type ToggleChangeEventReason = typeof REASONS.none;

export type ToggleChangeEventDetails = BaseUIChangeEventDetails<ToggleChangeEventReason>;

export interface ToggleProps<Value extends string = string>
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled' | 'value'>,
		NativeButtonProps,
		BaseUIComponentProps<ToggleState, HTMLElement> {
	/**
	 * Whether the toggle button is currently pressed. Bindable.
	 * This is the controlled counterpart of `defaultPressed`.
	 */
	pressed?: boolean | undefined;
	/**
	 * Whether the toggle button is currently pressed.
	 * This is the uncontrolled counterpart of `pressed`.
	 * @default false
	 */
	defaultPressed?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Callback fired when the pressed state is changed.
	 */
	onPressedChange?:
		| ((pressed: boolean, eventDetails: ToggleChangeEventDetails) => void)
		| undefined;
	/**
	 * A unique string that identifies the toggle when used
	 * inside a toggle group.
	 */
	value?: Value | undefined;
	/**
	 * The toggle's content. Receives the toggle state, as in base-ui-svelte.
	 */
	children?: Snippet<[ToggleState]> | undefined;
}
