// Public types for Menubar, following Base UI 1.9's `Menubar.Props` and `Menubar.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { MenuRootOrientation } from '../menu/types.js';

/** Kept from base-ui-svelte; the same as Base UI's `Menu.Root.Orientation`. */
export type MenubarOrientation = MenuRootOrientation;

export interface MenubarState {
	/**
	 * The orientation of the menubar.
	 */
	orientation: MenuRootOrientation;
	/**
	 * Whether the menubar is modal.
	 */
	modal: boolean;
	/**
	 * Whether any submenu within the menubar is open.
	 */
	hasSubmenuOpen: boolean;
}

export interface MenubarProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<MenubarState, HTMLDivElement> {
	/**
	 * Whether the menubar is modal.
	 * @default true
	 */
	modal?: boolean | undefined;
	/**
	 * Whether the whole menubar is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The orientation of the menubar.
	 * @default 'horizontal'
	 */
	orientation?: MenuRootOrientation | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item
	 * when the end of the list is reached while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	children?: Snippet | undefined;
}
