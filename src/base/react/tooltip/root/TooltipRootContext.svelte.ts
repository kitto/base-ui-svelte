// Svelte port of packages/react/src/tooltip/root/TooltipRootContext.ts @ v1.9.0
// The context is the root's store.
import { getContext, setContext } from 'svelte';
import type { TooltipStore } from '../store/TooltipStore.js';

export type TooltipRootContext<Payload = unknown> = TooltipStore<Payload>;

const TooltipRootContextKey = Symbol('TooltipRootContext');

export function setTooltipRootContext(value: TooltipRootContext | undefined) {
	setContext(TooltipRootContextKey, value);
}

export function useTooltipRootContext(optional?: false): TooltipRootContext;
export function useTooltipRootContext(optional: true): TooltipRootContext | undefined;
export function useTooltipRootContext(optional?: boolean) {
	const context = getContext<TooltipRootContext | undefined>(TooltipRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: TooltipRootContext is missing. Tooltip parts must be placed within <Tooltip.Root>.',
		);
	}

	return context;
}
