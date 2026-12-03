// Ported from mui/base-ui packages/react/src/utils/useRegisteredLabelId.ts @ v1.9.0
// Svelte: `idProp` is a getter and the result is a getter. Call during component init.
import type { Dispatch, SetStateAction } from '../../shims/react.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useBaseUiId } from '../internals/useBaseUiId.js';

// PORT: the label that last registered for each target. A keyed label swap with an outro mounts
// the new label before the old one is destroyed (React destroys first), so a cleanup only clears
// the id while its own label is still the registered one.
const owners = new WeakMap<object, symbol>();

export function useRegisteredLabelId(
	idProp: () => string | undefined,
	setLabelId: Dispatch<SetStateAction<string | undefined>>,
	generatedId?: string,
	// PORT: what identifies the labelled target when `setLabelId` is a per-instance wrapper.
	ownerKey: object = setLabelId,
): () => string | undefined {
	const id = $derived(useBaseUiId(idProp(), generatedId));

	useIsoLayoutEffect(
		() => {
			const current = id;
			const owner = Symbol('label');
			owners.set(ownerKey, owner);
			setLabelId(current);
			return () => {
				if (owners.get(ownerKey) !== owner) {
					return;
				}
				owners.delete(ownerKey);
				setLabelId((currentId) => (currentId === current ? undefined : currentId));
			};
		},
		() => [id, setLabelId],
	);

	return () => id;
}
