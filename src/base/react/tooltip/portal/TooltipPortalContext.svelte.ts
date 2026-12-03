// Svelte port of packages/react/src/tooltip/portal/TooltipPortalContext.ts @ v1.9.0
// Svelte: the context holds a getter for `keepMounted`.
import { getContext, setContext } from 'svelte';

const TooltipPortalContextKey = Symbol('TooltipPortalContext');

export function setTooltipPortalContext(getKeepMounted: () => boolean) {
	setContext(TooltipPortalContextKey, getKeepMounted);
}

export function useTooltipPortalContext(): () => boolean {
	const value = getContext<(() => boolean) | undefined>(TooltipPortalContextKey);
	if (value === undefined) {
		throw new Error('Base UI: <Tooltip.Portal> is missing.');
	}
	return value;
}
