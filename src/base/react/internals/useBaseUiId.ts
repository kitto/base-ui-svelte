// Ported from mui/base-ui packages/react/src/internals/useBaseUiId.ts @ v1.9.0
import { useId } from '../../utils/useId.js';

/**
 * Wraps `useId` and prefixes generated `id`s with `base-ui-`
 * @param {string | undefined} idOverride overrides the generated id when provided
 * @param {string | undefined} generatedId Svelte port: the calling component's `$props.id()`
 * @returns {string}
 */
export function useBaseUiId(idOverride?: string, generatedId?: string): string {
	return useId(idOverride, 'base-ui', generatedId);
}
