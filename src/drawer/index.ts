export * as Drawer from './index.parts.js';
export { DrawerHandle, createDrawerHandle } from '../base/react/drawer/handle.js';
/** The base-ui-svelte names for `Drawer.createHandle` and `Drawer.Handle`. */
export {
	createDrawerHandle as createHandle,
	DrawerHandle as Handle,
} from '../base/react/drawer/handle.js';

export type * from './types.js';

export * as DrawerBackdropCssVariables from '../base/react/drawer/backdrop/DrawerBackdropCssVars.js';
export * as DrawerBackdropDataAttributes from '../base/react/drawer/backdrop/DrawerBackdropDataAttributes.js';
export * as DrawerPopupCssVariables from '../base/react/drawer/popup/DrawerPopupCssVars.js';
export * as DrawerPopupDataAttributes from '../base/react/drawer/popup/DrawerPopupDataAttributes.js';
export * as DrawerSwipeAreaDataAttributes from '../base/react/drawer/swipe-area/DrawerSwipeAreaDataAttributes.js';
export * as DrawerViewportCssVariables from '../base/react/drawer/viewport/DrawerViewportCssVars.js';
export * as DrawerViewportDataAttributes from '../base/react/drawer/viewport/DrawerViewportDataAttributes.js';
export * as DrawerTriggerDataAttributes from '../base/react/dialog/trigger/DialogTriggerDataAttributes.js';
export * as DrawerCloseDataAttributes from '../base/react/dialog/close/DialogCloseDataAttributes.js';
