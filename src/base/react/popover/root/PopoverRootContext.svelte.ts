// Svelte port of packages/react/src/popover/root/PopoverRootContext.ts @ v1.9.0
// The context is the root's store.
import { getContext, setContext } from 'svelte';
import type { PopoverStore } from '../store/PopoverStore.js';

export type PopoverRootContext<Payload = unknown> = PopoverStore<Payload>;

const PopoverRootContextKey = Symbol('PopoverRootContext');

export function setPopoverRootContext(value: PopoverRootContext | undefined) {
	setContext(PopoverRootContextKey, value);
}

export function usePopoverRootContext(optional?: false): PopoverRootContext;
export function usePopoverRootContext(optional: true): PopoverRootContext | undefined;
export function usePopoverRootContext(optional?: boolean) {
	const context = getContext<PopoverRootContext | undefined>(PopoverRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: PopoverRootContext is missing. Popover parts must be placed within <Popover.Root>.',
		);
	}

	return context;
}
