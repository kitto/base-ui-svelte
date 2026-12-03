// Svelte port of packages/react/src/scroll-area/scrollbar/ScrollAreaScrollbarContext.ts @ v1.9.0
// The value is a getter, because a scrollbar's `orientation` prop can change.
import { getContext, setContext } from 'svelte';

export type ScrollAreaScrollbarContext = 'horizontal' | 'vertical';

const ScrollAreaScrollbarContextKey = Symbol('ScrollAreaScrollbarContext');

export function setScrollAreaScrollbarContext(getOrientation: () => ScrollAreaScrollbarContext) {
	setContext(ScrollAreaScrollbarContextKey, getOrientation);
}

export function useScrollAreaScrollbarContext(): () => ScrollAreaScrollbarContext {
	const context = getContext<(() => ScrollAreaScrollbarContext) | undefined>(
		ScrollAreaScrollbarContextKey,
	);
	if (context === undefined) {
		throw new Error(
			'Base UI: ScrollAreaScrollbarContext is missing. ScrollAreaScrollbar parts must be placed within <ScrollArea.Scrollbar>.',
		);
	}
	return context;
}
