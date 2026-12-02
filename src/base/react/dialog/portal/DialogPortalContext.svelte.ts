// Svelte port of packages/react/src/dialog/portal/DialogPortalContext.ts @ v1.9.0
// The value is `keepMounted`, read through a getter because the prop can change.
import { getContext, setContext } from 'svelte';

const DialogPortalContext = Symbol('DialogPortalContext');

export function setDialogPortalContext(getKeepMounted: () => boolean) {
	setContext(DialogPortalContext, getKeepMounted);
}

export function useDialogPortalContext(): () => boolean {
	const value = getContext<(() => boolean) | undefined>(DialogPortalContext);
	if (value === undefined) {
		throw new Error('Base UI: <Dialog.Portal> is missing.');
	}
	return value;
}
