// Svelte port of packages/react/src/preview-card/positioner/PreviewCardPositionerContext.ts @ v1.9.0
// Svelte: the context is the anchor positioning result, whose fields are getters.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type PreviewCardPositionerContext = Pick<
	UseAnchorPositioningReturnValue,
	'side' | 'align' | 'arrowRef' | 'arrowUncentered' | 'arrowStyles'
>;

const PreviewCardPositionerContextKey = Symbol('PreviewCardPositionerContext');

export function setPreviewCardPositionerContext(value: PreviewCardPositionerContext) {
	setContext(PreviewCardPositionerContextKey, value);
}

export function usePreviewCardPositionerContext() {
	const context = getContext<PreviewCardPositionerContext | undefined>(
		PreviewCardPositionerContextKey,
	);
	if (context === undefined) {
		throw new Error(
			'Base UI: PreviewCardPositionerContext is missing. PreviewCardPositioner parts must be placed within <PreviewCard.Positioner>.',
		);
	}
	return context;
}
