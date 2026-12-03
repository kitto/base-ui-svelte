// Svelte port of packages/react/src/tooltip/provider/TooltipProviderContext.ts @ v1.9.0
// Svelte: the context holds a getter for the provider's `delay`.
import { getContext, setContext } from 'svelte';

const TooltipProviderContextKey = Symbol('TooltipProviderContext');

/**
 * Holds the provider's `delay` value. `closeDelay` is handled by the delay group.
 */
export function setTooltipProviderContext(getDelay: () => number | undefined) {
	setContext(TooltipProviderContextKey, getDelay);
}

export function useTooltipProviderContext(): () => number | undefined {
	const getDelay = getContext<(() => number | undefined) | undefined>(TooltipProviderContextKey);
	return getDelay ?? (() => undefined);
}
