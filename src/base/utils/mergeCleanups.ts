// Ported from mui/base-ui packages/utils/src/mergeCleanups.ts @ v1.9.0
type Cleanup = false | null | undefined | (() => void);

/**
 * Combines multiple cleanup functions into a single cleanup function.
 */
export function mergeCleanups(...cleanups: Cleanup[]) {
	return () => {
		for (let i = 0; i < cleanups.length; i += 1) {
			const cleanup = cleanups[i];
			if (cleanup) {
				cleanup();
			}
		}
	};
}
