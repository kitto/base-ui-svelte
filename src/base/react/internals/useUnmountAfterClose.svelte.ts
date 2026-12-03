// Ported from mui/base-ui packages/react/src/internals/useUnmountAfterClose.ts @ v1.9.0
// Svelte: parameters come through a getter. `mounted`, `transitionStatus` and
// `preventUnmountingOnClose` are getters on the result. Call during component init.
import { flushSync, untrack } from 'svelte';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useTransitionStatus } from './useTransitionStatus.svelte.js';
import { useOpenChangeComplete } from './useOpenChangeComplete.svelte.js';
import type * as React from '../../shims/react.js';

export interface UseUnmountAfterCloseParameters {
	/**
	 * Whether the popup is open.
	 */
	open: boolean;
	/**
	 * Ref to the element whose closing animations are awaited before unmounting.
	 */
	ref: React.RefObject<HTMLElement | null>;
	/**
	 * Whether the current close cycle asked to keep the popup mounted until the `unmount` action
	 * is called. Ignored while `open`.
	 */
	preventUnmountOnClose: boolean;
	/**
	 * Writes `preventUnmountOnClose`. Opening starts a new close cycle, so the hook clears it
	 * whenever `open` becomes `true`.
	 */
	setPreventUnmountOnClose: (preventUnmountOnClose: boolean) => void;
	/**
	 * Runs once per unmount, whether it completed automatically or through `forceUnmount`.
	 */
	onUnmount: () => void;
	/**
	 * Whether a popup that mounts already open should still play its enter transition.
	 * See `useTransitionStatus`.
	 */
	animateInitialOpen?: boolean | undefined;
}

/**
 * Keeps a popup mounted through its closing animation and unmounts it once the animation
 * finishes, unless the close cycle opted out through `preventUnmountOnClose`.
 * Store-agnostic: hosts sync `mounted` and `transitionStatus` wherever they need them.
 *
 * @returns `forceUnmount` unmounts the popup immediately. It is a no-op once the popup is already
 *   unmounted, so calling it after the automatic unmount doesn't repeat the completion callback,
 *   and a call while the popup is open only takes effect if a close commits in the same batch.
 */
export function useUnmountAfterClose(getParameters: () => UseUnmountAfterCloseParameters) {
	const open = () => getParameters().open;

	const transition = useTransitionStatus(
		open,
		false,
		false,
		untrack(getParameters).animateInitialOpen ?? false,
	);

	// Opening starts a new close cycle. Derive so the close-completion hook below reads the value
	// on the same pass, and clear the stored value so it doesn't leak into the next close.
	const preventUnmountingOnClose = $derived(open() ? false : getParameters().preventUnmountOnClose);
	useIsoLayoutEffect(
		() => {
			if (open()) {
				getParameters().setPreventUnmountOnClose(false);
			}
		},
		() => [open()],
	);

	// Mirrors `mounted` synchronously so repeated `forceUnmount()` calls in one batch complete
	// closing once.
	let mountedRef = untrack(() => transition.mounted);
	let pendingUnmount = false;

	const unmount = () => {
		mountedRef = false;
		transition.setMounted(false);
		getParameters().onUnmount();
	};

	useIsoLayoutEffect(() => {
		mountedRef = transition.mounted;
	});

	const forceUnmount = () => {
		if (!mountedRef) {
			return;
		}
		if (untrack(open)) {
			// Svelte port: React defers to the batch's commit. Here a close in the same tick has not
			// flushed yet, so flush it, then decide: unmount if the popup closed, otherwise drop the call.
			if (pendingUnmount) {
				return;
			}
			pendingUnmount = true;
			queueMicrotask(() => {
				pendingUnmount = false;
				flushSync();
				if (!untrack(open) && mountedRef) {
					unmount();
				}
			});
			return;
		}
		unmount();
	};

	useOpenChangeComplete(() => ({
		enabled: transition.mounted && !open() && !preventUnmountingOnClose,
		open: open(),
		ref: getParameters().ref,
		onComplete() {
			if (!untrack(open)) {
				forceUnmount();
			}
		},
	}));

	return {
		get mounted() {
			return transition.mounted;
		},
		get transitionStatus() {
			return transition.transitionStatus;
		},
		get preventUnmountingOnClose() {
			return preventUnmountingOnClose;
		},
		forceUnmount,
	};
}
