// Svelte port of packages/react/src/tooltip/positioner/TooltipPositionerContext.ts @ v1.9.0
// Svelte: the context is the anchor positioning result, whose fields are getters.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type TooltipPositionerContext = Pick<
	UseAnchorPositioningReturnValue,
	'side' | 'align' | 'arrowRef' | 'arrowUncentered' | 'arrowStyles'
>;

const TooltipPositionerContextKey = Symbol('TooltipPositionerContext');

export function setTooltipPositionerContext(value: TooltipPositionerContext) {
	setContext(TooltipPositionerContextKey, value);
}

export function useTooltipPositionerContext() {
	const context = getContext<TooltipPositionerContext | undefined>(TooltipPositionerContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: TooltipPositionerContext is missing. TooltipPositioner parts must be placed within <Tooltip.Positioner>.',
		);
	}
	return context;
}
