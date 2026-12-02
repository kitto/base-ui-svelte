// Svelte port of packages/react/src/navigation-menu/item/NavigationMenuItemContext.ts @ v1.9.0
// Svelte: `value` is read through a getter.
import { getContext, setContext } from 'svelte';

export interface NavigationMenuItemContextValue {
	readonly value: any;
}

const NavigationMenuItemContextKey = Symbol('NavigationMenuItemContext');

export function setNavigationMenuItemContext(value: NavigationMenuItemContextValue) {
	setContext(NavigationMenuItemContextKey, value);
}

export function useNavigationMenuItemContext() {
	const value = getContext<NavigationMenuItemContextValue | undefined>(
		NavigationMenuItemContextKey,
	);
	if (!value) {
		throw new Error(
			'Base UI: NavigationMenuItem parts must be used within a <NavigationMenu.Item>.',
		);
	}
	return value;
}
