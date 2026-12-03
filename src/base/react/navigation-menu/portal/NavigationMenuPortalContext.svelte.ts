// Svelte port of packages/react/src/navigation-menu/portal/NavigationMenuPortalContext.ts @ v1.9.0
// Svelte: the context holds a getter for `keepMounted`.
import { getContext, setContext } from 'svelte';

const NavigationMenuPortalContextKey = Symbol('NavigationMenuPortalContext');

export function setNavigationMenuPortalContext(getKeepMounted: () => boolean) {
	setContext(NavigationMenuPortalContextKey, getKeepMounted);
}

export function useNavigationMenuPortalContext(): () => boolean {
	const value = getContext<(() => boolean) | undefined>(NavigationMenuPortalContextKey);
	if (value === undefined) {
		throw new Error('Base UI: <NavigationMenu.Portal> is missing.');
	}
	return value;
}
