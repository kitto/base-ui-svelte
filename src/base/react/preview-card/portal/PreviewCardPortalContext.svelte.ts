// Svelte port of packages/react/src/preview-card/portal/PreviewCardPortalContext.ts @ v1.9.0
// Svelte: the context holds a getter for `keepMounted`.
import { getContext, setContext } from 'svelte';

const PreviewCardPortalContextKey = Symbol('PreviewCardPortalContext');

export function setPreviewCardPortalContext(getKeepMounted: () => boolean) {
	setContext(PreviewCardPortalContextKey, getKeepMounted);
}

export function usePreviewCardPortalContext(): () => boolean {
	const value = getContext<(() => boolean) | undefined>(PreviewCardPortalContextKey);
	if (value === undefined) {
		throw new Error('Base UI: <PreviewCard.Portal> is missing.');
	}
	return value;
}
