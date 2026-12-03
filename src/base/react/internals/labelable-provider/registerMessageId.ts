// Svelte-only helper for Field.Description and Field.Error.
// PORT: Base UI appends the id on mount and filters it out on unmount. A keyed swap with an outro
// mounts the replacement (often with the same explicit id) before the old one is destroyed, which
// React never does, so the filter would also drop the replacement's id. Count the mounted owners of
// each id per provider and only add or remove the id at the first and last of them.
import type { Dispatch, SetStateAction } from '../../../shims/react.js';

const counts = new WeakMap<object, Map<string, number>>();

export function registerMessageId(
	setMessageIds: Dispatch<SetStateAction<string[]>>,
	id: string,
): () => void {
	let ids = counts.get(setMessageIds);
	if (!ids) {
		ids = new Map();
		counts.set(setMessageIds, ids);
	}
	const registered = ids;
	const count = registered.get(id) ?? 0;
	registered.set(id, count + 1);
	if (count === 0) {
		setMessageIds((v) => v.concat(id));
	}

	return () => {
		const remaining = (registered.get(id) ?? 1) - 1;
		if (remaining > 0) {
			registered.set(id, remaining);
			return;
		}
		registered.delete(id);
		setMessageIds((v) => v.filter((item) => item !== id));
	};
}
