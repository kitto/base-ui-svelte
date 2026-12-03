// Ported from mui/base-ui packages/react/src/drawer/trigger/DrawerTrigger.tsx @ v1.9.0
// `Drawer.Trigger` is `Dialog.Trigger` typed with Drawer's props, so its `handle` takes a
// `DrawerHandle` and not a `DialogHandle`.
import type { Component } from 'svelte';
import DialogTrigger from '../dialog/dialog-trigger.svelte';
import type { DrawerTriggerProps } from './types.js';

type DrawerTriggerComponent<Payload> = Component<DrawerTriggerProps<Payload>, object, 'ref'>;

interface DrawerTrigger {
	<Payload = unknown>(
		...args: Parameters<DrawerTriggerComponent<Payload>>
	): ReturnType<DrawerTriggerComponent<Payload>>;
}

const DrawerTrigger = DialogTrigger as unknown as DrawerTrigger;

export default DrawerTrigger;
