// Svelte port of packages/react/src/internals/direction-context/DirectionContext.tsx @ v1.9.0
// React context becomes Svelte context under the key DirectionProvider already sets.
import { getContext, hasContext } from 'svelte';
import { DIRECTION_CONTEXT } from '../../../../internal/context-keys.js';

export type TextDirection = 'ltr' | 'rtl';

export type DirectionContext = {
	direction: TextDirection;
};

/** Reads the direction. Call during component init; the result's `direction` is reactive. */
export function useDirectionContext(): DirectionContext | undefined {
	return hasContext(DIRECTION_CONTEXT)
		? getContext<DirectionContext>(DIRECTION_CONTEXT)
		: undefined;
}

/**
 * Svelte port: returns a getter, because the provider's direction can change after init.
 */
export function useDirection(): () => TextDirection {
	const context = useDirectionContext();
	return () => context?.direction ?? 'ltr';
}
