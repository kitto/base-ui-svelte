// Svelte port of packages/react/src/popover/portal/PopoverPortalContext.ts @ v1.9.0
// Svelte: the context holds a getter for `keepMounted`.
import { getContext, setContext } from 'svelte';

const PopoverPortalContextKey = Symbol('PopoverPortalContext');

export function setPopoverPortalContext(getKeepMounted: () => boolean) {
	setContext(PopoverPortalContextKey, getKeepMounted);
}

export function usePopoverPortalContext(): () => boolean {
	const value = getContext<(() => boolean) | undefined>(PopoverPortalContextKey);
	if (value === undefined) {
		throw new Error('Base UI: <Popover.Portal> is missing.');
	}
	return value;
}
