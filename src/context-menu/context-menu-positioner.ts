// Ported from mui/base-ui packages/react/src/context-menu/positioner/ContextMenuPositioner.tsx @ v1.9.0
// `ContextMenu.Positioner` is `Menu.Positioner` with Context Menu's prop documentation.
import type { Component } from 'svelte';
import MenuPositioner from '../menu/menu-positioner.svelte';
import type { ContextMenuPositionerProps } from './types.js';

const ContextMenuPositioner = MenuPositioner as unknown as Component<
	ContextMenuPositionerProps,
	object,
	'ref'
>;

export default ContextMenuPositioner;
