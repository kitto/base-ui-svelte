// Svelte port of packages/react/src/menu/root/MenuRootContext.ts @ v1.9.0
// Svelte: the root sets one object whose reactive fields are getters, so do not destructure it.
import { getContext, setContext } from 'svelte';
import type { MenuStore } from '../store/MenuStore.js';
import type { MenuParent, MenuRoot } from './MenuRoot.js';

export interface MenuRootContext<Payload = unknown> {
	store: MenuStore<Payload>;
	parent: MenuParent;
	orientation: MenuRoot.Orientation;
	loopFocus: boolean;
	allowEscape: boolean;
	defaultFloatingId: string | undefined;
	setRenderedFloatingId: (id: string | undefined) => void;
	virtualFocus: boolean;
	parentVirtualFocus: boolean;
	syncHighlightedItem: () => void;
}

const MenuRootContextKey = Symbol('MenuRootContext');

export function setMenuRootContext(value: MenuRootContext | undefined) {
	setContext(MenuRootContextKey, value);
}

export function useMenuRootContext(optional?: false): MenuRootContext;
export function useMenuRootContext(optional: true): MenuRootContext | undefined;
export function useMenuRootContext(optional?: boolean) {
	const context = getContext<MenuRootContext | undefined>(MenuRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: MenuRootContext is missing. Menu parts must be placed within <Menu.Root>.',
		);
	}

	return context;
}
