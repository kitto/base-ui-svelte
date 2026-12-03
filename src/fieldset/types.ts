// Public types for Fieldset, following Base UI 1.9's `Fieldset.*.Props` and `Fieldset.*.State`.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLFieldsetAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';

export interface FieldsetRootState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
}

export interface FieldsetRootProps
	extends
		Omit<HTMLFieldsetAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<FieldsetRootState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface FieldsetLegendState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
}

export interface FieldsetLegendProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<FieldsetLegendState, HTMLDivElement> {
	children?: Snippet | undefined;
}
