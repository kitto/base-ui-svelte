// Svelte port of packages/react/src/menu/submenu-root/MenuSubmenuRootContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';
import type { BaseUIEvent } from '../../internals/types.js';

export interface MenuSubmenuRootContext {
	getReturnElement?: (() => HTMLElement | null | false) | undefined;
	onTriggerKeyDown?: ((event: BaseUIEvent<KeyboardEvent>) => void) | undefined;
	onPopupKeyDown?: ((event: KeyboardEvent) => void) | undefined;
}

const MenuSubmenuRootContextKey = Symbol('MenuSubmenuRootContext');

export function setMenuSubmenuRootContext(value: MenuSubmenuRootContext | undefined) {
	setContext(MenuSubmenuRootContextKey, value);
}

export function useMenuSubmenuRootContext(): MenuSubmenuRootContext | undefined {
	return getContext<MenuSubmenuRootContext | undefined>(MenuSubmenuRootContextKey);
}
