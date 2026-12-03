// Ported from mui/base-ui packages/react/src/direction-provider/DirectionProvider.tsx @ v1.9.0 (types)
import type { Snippet } from 'svelte';
import type { TextDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';

export type { TextDirection };

/** base-ui-svelte's context shape. Kept for compatibility. */
export type DirectionContext = {
	readonly direction: TextDirection;
};

// oxlint-disable-next-line typescript/no-empty-object-type
export interface DirectionProviderState {}

export interface DirectionProviderProps {
	children?: Snippet | undefined;
	/**
	 * The reading direction of the text
	 * @default 'ltr'
	 */
	direction?: TextDirection | undefined;
}
