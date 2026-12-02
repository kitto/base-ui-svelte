// The `Tooltip.*` namespace, as packages/react/src/tooltip/index.parts.ts in Base UI.
export { default as Root } from './tooltip-root.svelte';
export { default as Trigger } from './tooltip-trigger.svelte';
export { default as Portal } from './tooltip-portal.svelte';
export { default as Positioner } from './tooltip-positioner.svelte';
export { default as Popup } from './tooltip-popup.svelte';
export { default as Arrow } from './tooltip-arrow.svelte';
export { default as Provider } from './tooltip-provider.svelte';
export { default as Viewport } from './tooltip-viewport.svelte';
export {
	TooltipHandle as Handle,
	createTooltipHandle as createHandle,
} from '../base/react/tooltip/store/TooltipHandle.js';
