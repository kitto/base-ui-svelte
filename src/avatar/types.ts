// Public types for Avatar, following Base UI 1.9's `Avatar.*.Props` and `Avatar.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLImgAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

export type ImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface AvatarRootState {
	imageLoadingStatus: ImageLoadingStatus;
}

export interface AvatarRootProps
	extends
		Omit<HTMLAttributes<HTMLSpanElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<AvatarRootState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

export interface AvatarImageState extends AvatarRootState {
	transitionStatus: TransitionStatus;
}

export interface AvatarImageProps
	extends
		Omit<HTMLImgAttributes, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<AvatarImageState, HTMLImageElement> {
	/**
	 * Callback fired when the loading status changes.
	 */
	onLoadingStatusChange?: ((status: ImageLoadingStatus) => void) | undefined;
	/**
	 * Whether the image element stays mounted and loads in place instead of being preloaded.
	 * Supports `loading="lazy"` and optimized image components.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

export interface AvatarFallbackState extends AvatarRootState {}

export interface AvatarFallbackProps
	extends
		Omit<HTMLAttributes<HTMLSpanElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<AvatarFallbackState, HTMLSpanElement> {
	/**
	 * How long to wait before showing the fallback. Specified in milliseconds.
	 *
	 * @default 0
	 */
	delay?: number | undefined;
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte. */
export type AvatarContext =
	import('../base/react/avatar/root/AvatarRootContext.js').AvatarRootContext;
