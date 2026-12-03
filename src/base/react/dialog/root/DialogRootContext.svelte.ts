// Svelte port of packages/react/src/dialog/root/DialogRootContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';
import type { DialogStore } from '../store/DialogStore.js';

const DialogRootContext = Symbol('DialogRootContext');

export function setDialogRootContext(store: DialogStore<unknown>) {
	setContext(DialogRootContext, store);
}

export function useDialogRootContext(optional?: false): DialogStore<unknown>;
export function useDialogRootContext(optional: true): DialogStore<unknown> | undefined;
export function useDialogRootContext(optional?: boolean) {
	const store = getContext<DialogStore<unknown> | undefined>(DialogRootContext);

	if (!optional && store === undefined) {
		throw new Error(
			'Base UI: DialogRootContext is missing. Dialog parts must be placed within <Dialog.Root>.',
		);
	}

	return store;
}
