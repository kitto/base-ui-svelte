// Svelte-only: React reaches these as ContextMenu.CheckboxItem.ChangeEventDetails and so on,
// through the Menu parts ContextMenu re-exports; the flat aliases stand in for that namespace.
// Checked by `pnpm check`; never run.
import type {
	ContextMenuCheckboxItemChangeEventDetails,
	ContextMenuCheckboxItemChangeEventReason,
	ContextMenuRadioGroupChangeEventDetails,
	ContextMenuRadioGroupChangeEventReason,
	ContextMenuSubmenuRootChangeEventDetails,
	ContextMenuSubmenuRootChangeEventReason,
	MenuCheckboxItemChangeEventDetails,
	MenuCheckboxItemChangeEventReason,
	MenuRadioGroupChangeEventDetails,
	MenuRadioGroupChangeEventReason,
	MenuSubmenuRootChangeEventDetails,
	MenuSubmenuRootChangeEventReason,
} from '../../src/index.js';
import { expectType } from './expectType.js';

export function sharedChangeEventTypes(
	checkbox: ContextMenuCheckboxItemChangeEventDetails,
	checkboxReason: ContextMenuCheckboxItemChangeEventReason,
	radio: ContextMenuRadioGroupChangeEventDetails,
	radioReason: ContextMenuRadioGroupChangeEventReason,
	submenu: ContextMenuSubmenuRootChangeEventDetails,
	submenuReason: ContextMenuSubmenuRootChangeEventReason,
) {
	expectType<MenuCheckboxItemChangeEventDetails, typeof checkbox>(checkbox);
	expectType<MenuCheckboxItemChangeEventReason, typeof checkboxReason>(checkboxReason);
	expectType<MenuRadioGroupChangeEventDetails, typeof radio>(radio);
	expectType<MenuRadioGroupChangeEventReason, typeof radioReason>(radioReason);
	expectType<MenuSubmenuRootChangeEventDetails, typeof submenu>(submenu);
	expectType<MenuSubmenuRootChangeEventReason, typeof submenuReason>(submenuReason);
}
