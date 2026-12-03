// Svelte-only: Base UI types Drawer.Trigger as DrawerTrigger (DrawerTrigger.tsx), so a dialog's
// handle is refused. Checked by `pnpm check`; never run.
import type { ComponentProps } from 'svelte';
import { Dialog, Drawer } from '../../src/index.js';
import type { DrawerTriggerProps } from '../../src/index.js';
import { expectType } from './expectType.js';

declare const internals: Parameters<typeof Drawer.Trigger>[0];

export function drawerTriggerTakesDrawerHandle() {
	Drawer.Trigger(internals, { handle: Drawer.createHandle<number>(), payload: 1 });
	// @ts-expect-error - a dialog's handle is not a drawer's
	Drawer.Trigger(internals, { handle: Dialog.createHandle() });
}

export function drawerTriggerProps(props: ComponentProps<typeof Drawer.Trigger>) {
	expectType<DrawerTriggerProps['handle'], typeof props.handle>(props.handle);
}
