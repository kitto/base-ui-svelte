// Public types for ScrollArea, following Base UI 1.9's `ScrollArea.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export interface ScrollAreaRootState {
	/**
	 * Whether the scroll area is being scrolled.
	 */
	scrolling: boolean;
	/**
	 * Whether horizontal overflow is present.
	 */
	hasOverflowX: boolean;
	/**
	 * Whether vertical overflow is present.
	 */
	hasOverflowY: boolean;
	/**
	 * Whether there is overflow on the inline start side for the horizontal axis.
	 */
	overflowXStart: boolean;
	/**
	 * Whether there is overflow on the inline end side for the horizontal axis.
	 */
	overflowXEnd: boolean;
	/**
	 * Whether there is overflow on the block start side.
	 */
	overflowYStart: boolean;
	/**
	 * Whether there is overflow on the block end side.
	 */
	overflowYEnd: boolean;
	/**
	 * Whether the scrollbar corner is hidden.
	 */
	cornerHidden: boolean;
}

export interface ScrollAreaRootProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ScrollAreaRootState, HTMLDivElement> {
	/**
	 * The threshold in pixels that must be passed before the overflow edge attributes are applied.
	 * Accepts a single number for all edges or an object to configure them individually.
	 * @default 0
	 */
	overflowEdgeThreshold?:
		| number
		| Partial<{
				xStart: number;
				xEnd: number;
				yStart: number;
				yEnd: number;
		  }>
		| undefined;
	children?: Snippet | undefined;
}

export interface ScrollAreaViewportState extends ScrollAreaRootState {}

export interface ScrollAreaViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ScrollAreaViewportState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ScrollAreaContentState extends ScrollAreaRootState {}

export interface ScrollAreaContentProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ScrollAreaContentState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ScrollAreaScrollbarState extends ScrollAreaRootState {
	/**
	 * Whether the scroll area is being hovered.
	 */
	hovering: boolean;
	/**
	 * Whether the scroll area is being scrolled.
	 */
	scrolling: boolean;
	/**
	 * The orientation of the scrollbar.
	 */
	orientation: 'vertical' | 'horizontal';
}

export interface ScrollAreaScrollbarProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ScrollAreaScrollbarState, HTMLDivElement> {
	/**
	 * Whether the scrollbar controls vertical or horizontal scroll.
	 * @default 'vertical'
	 */
	orientation?: 'vertical' | 'horizontal' | undefined;
	/**
	 * Whether to keep the HTML element in the DOM when the viewport isn't scrollable.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface ScrollAreaThumbState {
	/**
	 * Whether the scroll area is being scrolled.
	 */
	scrolling: boolean;
	/**
	 * The component orientation.
	 */
	orientation: 'horizontal' | 'vertical';
}

export interface ScrollAreaThumbProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ScrollAreaThumbState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ScrollAreaCornerState {}

export interface ScrollAreaCornerProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ScrollAreaCornerState, HTMLDivElement> {
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte: the scrollbar orientation. */
export type ScrollAreaOrientation = 'vertical' | 'horizontal';

/** Kept from base-ui-svelte: the type of the root context. */
export type ScrollAreaContext =
	import('../base/react/scroll-area/root/ScrollAreaRootContext.svelte.js').ScrollAreaRootContext;
