// Svelte port of packages/react/src/menu/portal/MenuPortalContext.ts @ v1.9.0
// Svelte: the context holds a getter for `keepMounted`.
import { getContext, setContext } from 'svelte';

const MenuPortalContextKey = Symbol('MenuPortalContext');

export function setMenuPortalContext(getKeepMounted: () => boolean) {
	setContext(MenuPortalContextKey, getKeepMounted);
}

export function useMenuPortalContext(): () => boolean {
	const value = getContext<(() => boolean) | undefined>(MenuPortalContextKey);
	if (value === undefined) {
		throw new Error('Base UI: <Menu.Portal> is missing.');
	}
	return value;
}
