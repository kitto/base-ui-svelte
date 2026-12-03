// Ported from mui/base-ui packages/react/src/avatar/image/useImageLoadingStatus.ts @ v1.9.0
// Svelte: arguments are getters and the result is `{ value, set }` in place of a state tuple.
// Attribute names are Svelte's (`srcset`, `crossorigin`, `referrerpolicy`). Call during init.
import type { HTMLImgAttributes } from 'svelte/elements';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { NOOP } from '../../../utils/empty.js';
import type { ImageLoadingStatus } from '../../../../avatar/types.js';

interface UseImageLoadingStatusOptions {
	referrerpolicy?: HTMLImgAttributes['referrerpolicy'] | undefined;
	crossorigin?: HTMLImgAttributes['crossorigin'] | undefined;
	sizes?: HTMLImgAttributes['sizes'] | undefined;
	srcset?: HTMLImgAttributes['srcset'] | undefined;
}

export interface ImageLoadingStatusState {
	readonly value: ImageLoadingStatus;
	set: (status: ImageLoadingStatus) => void;
}

export function useImageLoadingStatus(
	getSrc: () => string | undefined | null,
	getOptions: () => UseImageLoadingStatusOptions,
	getEnabled: () => boolean,
): ImageLoadingStatusState {
	let loadingStatus = $state<ImageLoadingStatus>('idle');

	function setLoadingStatus(status: ImageLoadingStatus) {
		loadingStatus = status;
	}

	useIsoLayoutEffect(
		() => {
			const src = getSrc();
			const { referrerpolicy, crossorigin, sizes, srcset } = getOptions();

			if (!getEnabled()) {
				return NOOP;
			}

			if (!src && !srcset) {
				setLoadingStatus('error');
				return NOOP;
			}

			let isMounted = true;
			const image = new window.Image();

			const updateStatus = (status: ImageLoadingStatus) => () => {
				if (!isMounted) {
					return;
				}

				setLoadingStatus(status);
			};

			setLoadingStatus('loading');
			image.onload = updateStatus('loaded');
			image.onerror = updateStatus('error');
			if (referrerpolicy) {
				image.referrerPolicy = referrerpolicy;
			}
			image.crossOrigin = crossorigin ?? null;
			if (sizes) {
				image.sizes = sizes;
			}
			if (srcset) {
				image.srcset = srcset;
			}
			if (src) {
				image.src = src;
			}

			// Fast path for cached/decoded images
			if (image.complete) {
				setLoadingStatus(image.naturalWidth > 0 ? 'loaded' : 'error');
			}

			return () => {
				isMounted = false;
			};
		},
		() => {
			const { referrerpolicy, crossorigin, sizes, srcset } = getOptions();
			return [getEnabled(), getSrc(), srcset, sizes, crossorigin, referrerpolicy];
		},
	);

	return {
		get value() {
			return loadingStatus;
		},
		set: setLoadingStatus,
	};
}
