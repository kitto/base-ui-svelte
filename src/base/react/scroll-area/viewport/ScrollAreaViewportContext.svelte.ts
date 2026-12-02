// Svelte port of packages/react/src/scroll-area/viewport/ScrollAreaViewportContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';

export interface ScrollAreaViewportContext {
	computeThumbPosition: () => void;
}

const ScrollAreaViewportContextKey = Symbol('ScrollAreaViewportContext');

export function setScrollAreaViewportContext(value: ScrollAreaViewportContext) {
	setContext(ScrollAreaViewportContextKey, value);
}

export function useScrollAreaViewportContext() {
	const context = getContext<ScrollAreaViewportContext | undefined>(ScrollAreaViewportContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: ScrollAreaViewportContext missing. ScrollAreaViewport parts must be placed within <ScrollArea.Viewport>.',
		);
	}
	return context;
}
