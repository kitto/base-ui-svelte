// Svelte port of packages/react/src/menu/checkbox-item/MenuCheckboxItemContext.ts @ v1.9.0
// Svelte: the item sets its state object, whose fields are getters.
import { getContext, setContext } from 'svelte';

export interface MenuCheckboxItemContext {
	checked: boolean;
	highlighted: boolean;
	disabled: boolean;
}

const MenuCheckboxItemContextKey = Symbol('MenuCheckboxItemContext');

export function setMenuCheckboxItemContext(value: MenuCheckboxItemContext) {
	setContext(MenuCheckboxItemContextKey, value);
}

export function useMenuCheckboxItemContext() {
	const context = getContext<MenuCheckboxItemContext | undefined>(MenuCheckboxItemContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: MenuCheckboxItemContext is missing. MenuCheckboxItem parts must be placed within <Menu.CheckboxItem>.',
		);
	}

	return context;
}
