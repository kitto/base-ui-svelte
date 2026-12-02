// The `AlertDialog.*` namespace, as packages/react/src/alert-dialog/index.parts.ts in Base UI.
export { default as Root } from './alert-dialog-root.svelte';
export { default as Backdrop } from '../dialog/dialog-backdrop.svelte';
export { default as Close } from '../dialog/dialog-close.svelte';
export { default as Description } from '../dialog/dialog-description.svelte';
export { default as Popup } from '../dialog/dialog-popup.svelte';
export { default as Portal } from '../dialog/dialog-portal.svelte';
export { default as Title } from '../dialog/dialog-title.svelte';
export { default as Trigger } from '../dialog/dialog-trigger.svelte';
export { default as Viewport } from '../dialog/dialog-viewport.svelte';
export {
	AlertDialogHandle as Handle,
	createAlertDialogHandle as createHandle,
} from '../base/react/alert-dialog/handle.js';
