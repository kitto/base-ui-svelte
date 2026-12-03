// Svelte port of packages/react/src/popover/positioner/PopoverPositionerContext.ts @ v1.9.0
// Svelte: the context is the anchor positioning result, whose fields are getters.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type PopoverPositionerContext = Pick<
	UseAnchorPositioningReturnValue,
	'side' | 'align' | 'arrowRef' | 'arrowUncentered' | 'arrowStyles'
>;

const PopoverPositionerContextKey = Symbol('PopoverPositionerContext');

export function setPopoverPositionerContext(value: PopoverPositionerContext) {
	setContext(PopoverPositionerContextKey, value);
}

export function usePopoverPositionerContext() {
	const context = getContext<PopoverPositionerContext | undefined>(PopoverPositionerContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: PopoverPositionerContext is missing. PopoverPositioner parts must be placed within <Popover.Positioner>.',
		);
	}
	return context;
}
