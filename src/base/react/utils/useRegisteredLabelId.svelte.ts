// Ported from mui/base-ui packages/react/src/utils/useRegisteredLabelId.ts @ v1.9.0
// Svelte: `idProp` is a getter and the result is a getter. Call during component init.
import type { Dispatch, SetStateAction } from '../../shims/react.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useBaseUiId } from '../internals/useBaseUiId.js';

export function useRegisteredLabelId(
	idProp: () => string | undefined,
	setLabelId: Dispatch<SetStateAction<string | undefined>>,
	generatedId?: string,
): () => string | undefined {
	const id = $derived(useBaseUiId(idProp(), generatedId));

	useIsoLayoutEffect(
		() => {
			const current = id;
			setLabelId(current);
			return () => {
				setLabelId((currentId) => (currentId === current ? undefined : currentId));
			};
		},
		() => [id, setLabelId],
	);

	return () => id;
}
