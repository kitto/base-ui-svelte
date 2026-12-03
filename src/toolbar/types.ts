// Public types for Toolbar, following Base UI 1.9's `Toolbar.*.Props` and `Toolbar.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type {
	HTMLAnchorAttributes,
	HTMLAttributes,
	HTMLButtonAttributes,
	HTMLInputAttributes,
} from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { NativeButtonProps, Orientation } from '../base/react/internals/types.js';
import type { SeparatorProps, SeparatorState } from '../separator/types.js';

export type { Orientation };

/** Kept from base-ui-svelte; the same as Base UI's `Toolbar.Root.Orientation`. */
export type ToolbarOrientation = Orientation;

export type ToolbarRootOrientation = Orientation;

export interface ToolbarRootItemMetadata {
	disabled: boolean;
	focusableWhenDisabled: boolean;
}

export interface ToolbarRootState {
	/**
	 * Whether the component is disabled.
	 */
	disabled: boolean;
	/**
	 * The component orientation.
	 */
	orientation: ToolbarRootOrientation;
}

export interface ToolbarRootProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<ToolbarRootState, HTMLDivElement> {
	disabled?: boolean | undefined;
	/**
	 * The orientation of the toolbar.
	 * @default 'horizontal'
	 */
	orientation?: ToolbarRootOrientation | undefined;
	/**
	 * If `true`, using keyboard navigation will wrap focus to the other end of the toolbar once the end is reached.
	 *
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	/**
	 * The toolbar's content. Receives the root state, as base-ui-svelte passed `{ orientation }`.
	 */
	children?: Snippet<[ToolbarRootState]> | undefined;
}

/** The root context type. Kept from base-ui-svelte. */
export type { ToolbarRootContext as ToolbarContext } from '../base/react/toolbar/root/ToolbarRootContext.svelte.js';

export interface ToolbarGroupState extends ToolbarRootState {}

export interface ToolbarGroupProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<ToolbarGroupState, HTMLDivElement> {
	/**
	 * When `true` all toolbar items in the group are disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface ToolbarButtonState extends ToolbarRootState {
	/**
	 * Whether the component is disabled.
	 */
	disabled: boolean;
	/**
	 * Whether the component remains focusable when disabled.
	 */
	focusable: boolean;
}

export interface ToolbarButtonProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<ToolbarButtonState, HTMLElement> {
	/**
	 * When `true` the item is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * When `true` the item remains focusable when disabled.
	 * @default true
	 */
	focusableWhenDisabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface ToolbarLinkState {
	/**
	 * The component orientation.
	 */
	orientation: ToolbarRootOrientation;
}

export interface ToolbarLinkProps
	extends
		Omit<HTMLAnchorAttributes, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<ToolbarLinkState, HTMLAnchorElement> {
	children?: Snippet | undefined;
}

export interface ToolbarInputState extends ToolbarRootState {
	/**
	 * Whether the component is disabled.
	 */
	disabled: boolean;
	/**
	 * Whether the component remains focusable when disabled.
	 */
	focusable: boolean;
}

export interface ToolbarInputProps
	extends
		Omit<HTMLInputAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<ToolbarInputState, HTMLInputElement> {
	/**
	 * When `true` the item is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * When `true` the item remains focusable when disabled.
	 * @default true
	 */
	focusableWhenDisabled?: boolean | undefined;
	defaultValue?: HTMLInputAttributes['value'] | undefined;
}

export interface ToolbarSeparatorState extends SeparatorState {}

export interface ToolbarSeparatorProps extends SeparatorProps {
	/**
	 * The orientation of the separator. Defaults to the opposite of the toolbar's
	 * orientation, so a horizontal toolbar renders vertical separators.
	 */
	orientation?: Orientation | undefined;
}
