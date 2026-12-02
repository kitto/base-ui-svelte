// Public types for Separator, following Base UI 1.9's `Separator.Props` and `Separator.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { Orientation } from '../base/react/internals/types.js';

/** Kept from base-ui-svelte; the same as Base UI's `Orientation`. */
export type SeparatorOrientation = Orientation;

export interface SeparatorState {
	/**
	 * The orientation of the separator.
	 */
	orientation: Orientation;
}

export interface SeparatorProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<SeparatorState, HTMLDivElement> {
	/**
	 * The orientation of the separator.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
	children?: Snippet | undefined;
}
