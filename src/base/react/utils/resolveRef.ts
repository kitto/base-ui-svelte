// Ported from mui/base-ui packages/react/src/utils/resolveRef.ts @ v1.9.0
import type * as React from '../../shims/react.js';
/**
 * If the provided argument is a ref object, returns its `current` value.
 * Otherwise, returns the argument itself.
 */
export function resolveRef<T extends HTMLElement | null | undefined>(
	maybeRef: T | React.RefObject<T>,
): T {
	if (maybeRef == null) {
		return maybeRef;
	}

	return 'current' in maybeRef ? maybeRef.current : maybeRef;
}
