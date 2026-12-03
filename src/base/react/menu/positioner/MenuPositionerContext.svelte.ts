// Svelte port of packages/react/src/menu/positioner/MenuPositionerContext.ts @ v1.9.0
// Svelte: the context is the anchor positioning result, whose fields are getters.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type MenuPositionerContext = Pick<
	UseAnchorPositioningReturnValue,
	'side' | 'align' | 'arrowRef' | 'arrowUncentered' | 'arrowStyles' | 'context'
>;

const MenuPositionerContextKey = Symbol('MenuPositionerContext');

export function setMenuPositionerContext(value: MenuPositionerContext) {
	setContext(MenuPositionerContextKey, value);
}

export function useMenuPositionerContext(optional?: false): MenuPositionerContext;
export function useMenuPositionerContext(optional: true): MenuPositionerContext | undefined;
export function useMenuPositionerContext(optional?: boolean) {
	const context = getContext<MenuPositionerContext | undefined>(MenuPositionerContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: MenuPositionerContext is missing. MenuPositioner parts must be placed within <Menu.Positioner>.',
		);
	}
	return context;
}
