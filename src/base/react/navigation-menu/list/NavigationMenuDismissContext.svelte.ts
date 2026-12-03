// Svelte port of packages/react/src/navigation-menu/list/NavigationMenuDismissContext.ts @ v1.9.0
// Svelte: the context is a getter, since the dismiss props change with the active trigger.
import { getContext, setContext } from 'svelte';
import type { ElementProps } from '../../floating-ui-react/types.js';

const NavigationMenuDismissContextKey = Symbol('NavigationMenuDismissContext');

export function setNavigationMenuDismissContext(getValue: () => ElementProps | undefined) {
	setContext(NavigationMenuDismissContextKey, getValue);
}

export function useNavigationMenuDismissContext(): () => ElementProps | undefined {
	return (
		getContext<(() => ElementProps | undefined) | undefined>(NavigationMenuDismissContextKey) ??
		(() => undefined)
	);
}
