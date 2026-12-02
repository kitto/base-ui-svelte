// Svelte port of packages/react/src/menu/radio-item/MenuRadioItemContext.ts @ v1.9.0
// Svelte: the item sets its state object, whose fields are getters.
import { getContext, setContext } from 'svelte';

export interface MenuRadioItemContext {
	checked: boolean;
	highlighted: boolean;
	disabled: boolean;
}

const MenuRadioItemContextKey = Symbol('MenuRadioItemContext');

export function setMenuRadioItemContext(value: MenuRadioItemContext) {
	setContext(MenuRadioItemContextKey, value);
}

export function useMenuRadioItemContext() {
	const context = getContext<MenuRadioItemContext | undefined>(MenuRadioItemContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: MenuRadioItemContext is missing. MenuRadioItem parts must be placed within <Menu.RadioItem>.',
		);
	}

	return context;
}
