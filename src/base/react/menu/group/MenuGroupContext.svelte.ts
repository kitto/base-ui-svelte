// Svelte port of packages/react/src/menu/group/MenuGroupContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';

export type MenuGroupContext = (
	value: string | undefined | ((current: string | undefined) => string | undefined),
) => void;

const MenuGroupContextKey = Symbol('MenuGroupContext');

export function setMenuGroupContext(value: MenuGroupContext) {
	setContext(MenuGroupContextKey, value);
}

export function useMenuGroupRootContext() {
	const context = getContext<MenuGroupContext | undefined>(MenuGroupContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: MenuGroupContext is missing. Menu group parts must be used within <Menu.Group> or <Menu.RadioGroup>.',
		);
	}

	return context;
}
