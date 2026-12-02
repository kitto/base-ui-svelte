// The `Popover.*` namespace, as packages/react/src/popover/index.parts.ts in Base UI.
export { default as Root } from './popover-root.svelte';
export { default as Trigger } from './popover-trigger.svelte';
export { default as Portal } from './popover-portal.svelte';
export { default as Positioner } from './popover-positioner.svelte';
export { default as Popup } from './popover-popup.svelte';
export { default as Arrow } from './popover-arrow.svelte';
export { default as Backdrop } from './popover-backdrop.svelte';
export { default as Title } from './popover-title.svelte';
export { default as Description } from './popover-description.svelte';
export { default as Close } from './popover-close.svelte';
export { default as Viewport } from './popover-viewport.svelte';
export {
	PopoverHandle as Handle,
	createPopoverHandle as createHandle,
} from '../base/react/popover/store/PopoverHandle.js';
