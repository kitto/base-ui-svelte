// Svelte port of packages/react/src/menubar/MenubarContext.ts @ v1.9.0
// PORT: `Menubar` is not ported yet, so nothing sets this context and Menu reads `null`. The
// ported Menubar will set it with getters for its reactive fields.
import { getContext, setContext } from 'svelte';
import type * as React from '../../shims/react.js';
import type { MenuRoot } from '../menu/root/MenuRoot.js';

export interface MenubarContext {
	modal: boolean;
	disabled: boolean;
	contentElement: HTMLElement | null;
	setContentElement: (element: HTMLElement | null) => void;
	hasSubmenuOpen: boolean;
	setHasSubmenuOpen: (open: boolean) => void;
	orientation: MenuRoot.Orientation;
	allowMouseUpTriggerRef: React.RefObject<boolean>;
	rootId: string | undefined;
}

const MenubarContextKey = Symbol('MenubarContext');

export function setMenubarContext(value: MenubarContext | null) {
	setContext(MenubarContextKey, value);
}

export function useMenubarContext(optional?: false): MenubarContext;
export function useMenubarContext(optional: true): MenubarContext | null;
export function useMenubarContext(optional?: boolean) {
	const context = getContext<MenubarContext | null | undefined>(MenubarContextKey) ?? null;
	if (context === null && !optional) {
		throw new Error(
			'Base UI: MenubarContext is missing. Menubar parts must be placed within <Menubar>.',
		);
	}

	return context;
}
