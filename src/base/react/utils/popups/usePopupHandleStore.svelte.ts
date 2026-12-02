// Ported from mui/base-ui packages/react/src/utils/popups/usePopupHandleStore.ts @ v1.9.0
// Svelte: takes a getter for the handle and returns a getter for its current store. Call during init.
import { untrack } from 'svelte';
import type { PopupHandleStoreProvider } from './popupHandle.js';

/**
 * Reads the store currently exposed by a popup handle and subscribes to store-pointer changes.
 * Detached triggers use this to follow a handle as a root attaches or detaches: while no root is
 * attached, the handle exposes its fallback store; once a root attaches, subscribers re-render and
 * read from the live root store.
 *
 * Returns `undefined` when no handle is provided so callers can fall back to their root context.
 *
 * @param getHandle The popup handle to read from, or `undefined` when the trigger is not handle-bound.
 */
export function usePopupHandleStore<HandleStore>(
	getHandle: () => PopupHandleStoreProvider<HandleStore> | undefined,
): () => HandleStore | undefined {
	// Bumped when the handle's store pointer changes, so readers of the getter re-run.
	let version = $state(0);

	$effect.pre(() => {
		const handle = getHandle();
		if (handle === undefined) {
			return undefined;
		}
		return handle.subscribeStore(() => {
			// The listener can run inside another effect (a Root attaching its store), so the
			// increment must not make that effect depend on `version`.
			untrack(() => {
				version += 1;
			});
		});
	});

	return () => {
		void version;
		const handle = getHandle();
		return handle === undefined ? undefined : untrack(() => handle.store);
	};
}
