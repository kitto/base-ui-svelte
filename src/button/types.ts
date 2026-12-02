// Public types for Button, following Base UI 1.9's `Button.Props` and `Button.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { NativeButtonProps } from '../base/react/internals/types.js';

export interface ButtonState {
	/**
	 * Whether the button should ignore user interaction.
	 */
	disabled: boolean;
}

export interface ButtonProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<ButtonState, HTMLElement> {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the button should be focusable when disabled.
	 * @default false
	 */
	focusableWhenDisabled?: boolean | undefined;
	/**
	 * The button's content. Receives the button state, as in base-ui-svelte.
	 */
	children?: Snippet<[ButtonState]> | undefined;
}
