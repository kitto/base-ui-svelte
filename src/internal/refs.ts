// Ref helpers for internal parts. A ref is either a `{ current }` object or a callback that may
// return a cleanup, the two shapes Base UI's ported internals use.
export type RefLike<T = HTMLElement> =
	| { current: T | null }
	| ((instance: T | null) => void | (() => void));

/** Points `ref` at `node` and returns the cleanup that clears it again. */
export function setRef<T>(ref: RefLike<T> | null | undefined, node: T): () => void {
	if (ref == null) return () => {};
	if (typeof ref === 'function') {
		const cleanup = ref(node);
		return () => {
			if (typeof cleanup === 'function') cleanup();
			else ref(null);
		};
	}
	ref.current = node;
	return () => {
		if (ref.current === node) ref.current = null;
	};
}
