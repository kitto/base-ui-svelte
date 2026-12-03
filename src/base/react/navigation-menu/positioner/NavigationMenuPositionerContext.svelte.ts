// Svelte port of packages/react/src/navigation-menu/positioner/NavigationMenuPositionerContext.ts @ v1.9.0
// Svelte: the context is the anchor positioning result, whose fields are getters.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type NavigationMenuPositionerContext = UseAnchorPositioningReturnValue;

const NavigationMenuPositionerContextKey = Symbol('NavigationMenuPositionerContext');

export function setNavigationMenuPositionerContext(value: NavigationMenuPositionerContext) {
	setContext(NavigationMenuPositionerContextKey, value);
}

export function useNavigationMenuPositionerContext(
	optional: true,
): NavigationMenuPositionerContext | undefined;
export function useNavigationMenuPositionerContext(
	optional?: false,
): NavigationMenuPositionerContext;
export function useNavigationMenuPositionerContext(optional = false) {
	const context = getContext<NavigationMenuPositionerContext | undefined>(
		NavigationMenuPositionerContextKey,
	);
	if (!context && !optional) {
		throw new Error(
			'Base UI: NavigationMenuPositionerContext is missing. NavigationMenuPositioner parts must be placed within <NavigationMenu.Positioner>.',
		);
	}
	return context;
}
