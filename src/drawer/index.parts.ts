// The `Drawer.*` namespace, as packages/react/src/drawer/index.parts.ts in Base UI.
export { default as Backdrop } from './drawer-backdrop.svelte';
export { default as Close } from '../dialog/dialog-close.svelte';
export { default as Content } from './drawer-content.svelte';
export { default as Description } from '../dialog/dialog-description.svelte';
export { default as Indent } from './drawer-indent.svelte';
export { default as IndentBackground } from './drawer-indent-background.svelte';
export { default as Popup } from './drawer-popup.svelte';
export { default as Portal } from '../dialog/dialog-portal.svelte';
export { default as Provider } from './drawer-provider.svelte';
export { default as Root } from './drawer-root.svelte';
export { default as SwipeArea } from './drawer-swipe-area.svelte';
export { default as Title } from '../dialog/dialog-title.svelte';
export { default as Trigger } from '../dialog/dialog-trigger.svelte';
export { default as Viewport } from './drawer-viewport.svelte';
export { default as VirtualKeyboardProvider } from './drawer-virtual-keyboard-provider.svelte';
export {
	createDrawerHandle as createHandle,
	DrawerHandle as Handle,
} from '../base/react/drawer/handle.js';
