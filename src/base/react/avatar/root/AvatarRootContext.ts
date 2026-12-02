// Ported from mui/base-ui packages/react/src/avatar/root/AvatarRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import type { ImageLoadingStatus } from '../../../../avatar/types.js';

export interface AvatarRootContext {
	readonly imageLoadingStatus: ImageLoadingStatus;
	setImageLoadingStatus: Dispatch<SetStateAction<ImageLoadingStatus>>;
}

const AvatarRootContextKey = Symbol('AvatarRootContext');

export function setAvatarRootContext(value: AvatarRootContext) {
	setContext(AvatarRootContextKey, value);
}

export function useAvatarRootContext() {
	const context = getContext<AvatarRootContext | undefined>(AvatarRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: AvatarRootContext is missing. Avatar parts must be placed within <Avatar.Root>.',
		);
	}
	return context;
}
