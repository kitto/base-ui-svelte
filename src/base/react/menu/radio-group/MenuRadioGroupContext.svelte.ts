// Svelte port of packages/react/src/menu/radio-group/MenuRadioGroupContext.ts @ v1.9.0
// Svelte: the group sets one object whose `value` and `disabled` are getters.
import { getContext, setContext } from 'svelte';
import type { MenuRoot } from '../root/MenuRoot.js';

export interface MenuRadioGroupContext {
	value: any;
	setValue: (newValue: any, eventDetails: MenuRoot.ChangeEventDetails) => void;
	disabled: boolean;
}

const MenuRadioGroupContextKey = Symbol('MenuRadioGroupContext');

export function setMenuRadioGroupContext(value: MenuRadioGroupContext) {
	setContext(MenuRadioGroupContextKey, value);
}

export function useMenuRadioGroupContext() {
	const context = getContext<MenuRadioGroupContext | undefined>(MenuRadioGroupContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: MenuRadioGroupContext is missing. MenuRadioGroup parts must be placed within <Menu.RadioGroup>.',
		);
	}

	return context;
}
