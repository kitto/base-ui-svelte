// Svelte port of packages/react/src/scroll-area/root/ScrollAreaRootContext.ts @ v1.9.0
// The root passes an object whose state fields are getters, so parts read current values.
// React's `Dispatch<SetStateAction<T>>` setters take a value or an updater, as here.
import { getContext, setContext } from 'svelte';
import type { ScrollAreaRootState } from '../../../../scroll-area/types.js';

export type Coords = { x: number; y: number };
export type Size = { width: number; height: number };
export type OverflowEdges = { xStart: boolean; xEnd: boolean; yStart: boolean; yEnd: boolean };
export type HiddenState = { x: boolean; y: boolean; corner: boolean };

export type SetStateAction<T> = T | ((prev: T) => T);
type Ref<T> = { current: T };

export interface ScrollAreaRootContext {
	readonly cornerSize: Size;
	setCornerSize: (action: SetStateAction<Size>) => void;
	readonly thumbSize: Size;
	setThumbSize: (action: SetStateAction<Size>) => void;
	readonly hasMeasuredScrollbar: boolean;
	setHasMeasuredScrollbar: (action: SetStateAction<boolean>) => void;
	readonly touchModality: boolean;
	readonly hovering: boolean;
	setHovering: (action: SetStateAction<boolean>) => void;
	readonly scrollingX: boolean;
	readonly scrollingY: boolean;
	viewportRef: Ref<HTMLDivElement | null>;
	scrollbarYRef: Ref<HTMLDivElement | null>;
	thumbYRef: Ref<HTMLDivElement | null>;
	scrollbarXRef: Ref<HTMLDivElement | null>;
	thumbXRef: Ref<HTMLDivElement | null>;
	cornerRef: Ref<HTMLDivElement | null>;
	handlePointerDown: (event: PointerEvent) => void;
	handlePointerMove: (event: PointerEvent) => void;
	handlePointerUp: (event: PointerEvent) => void;
	handleScroll: (scrollPosition: Coords) => void;
	disableViewportSnap: () => void;
	readonly rootId: string | undefined;
	readonly hiddenState: HiddenState;
	setHiddenState: (action: SetStateAction<HiddenState>) => void;
	readonly overflowEdges: OverflowEdges;
	setOverflowEdges: (action: SetStateAction<OverflowEdges>) => void;
	readonly viewportState: ScrollAreaRootState;
	readonly overflowEdgeThreshold: {
		xStart: number;
		xEnd: number;
		yStart: number;
		yEnd: number;
	};
}

const ScrollAreaRootContextKey = Symbol('ScrollAreaRootContext');

export function setScrollAreaRootContext(value: ScrollAreaRootContext) {
	setContext(ScrollAreaRootContextKey, value);
}

export function useScrollAreaRootContext() {
	const context = getContext<ScrollAreaRootContext | undefined>(ScrollAreaRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: ScrollAreaRootContext is missing. ScrollArea parts must be placed within <ScrollArea.Root>.',
		);
	}
	return context;
}
