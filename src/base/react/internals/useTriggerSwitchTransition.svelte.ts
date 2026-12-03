// Ported from mui/base-ui packages/react/src/internals/useTriggerSwitchTransition.ts @ v1.9.0
// Svelte: parameters come through a getter; the store is read once. Call during component init.
import { untrack } from 'svelte';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useAnimationsFinished } from './useAnimationsFinished.js';

/**
 * Popover and Menu declare different `instantType` unions, so only the members
 * this hook touches are typed.
 */
interface TriggerSwitchStore {
	/**
	 * Read raw, because the `instantType` selector deliberately hides
	 * `trigger-change` while closed — which is exactly when it has to be cleared.
	 */
	readonly state: { readonly instantType: string | undefined };
	set(key: 'instantType', value: 'trigger-change' | undefined): void;
	select(key: 'open'): boolean;
}

export interface UseTriggerSwitchTransitionParameters {
	store: TriggerSwitchStore;
	/**
	 * The trigger element that currently owns the popup.
	 */
	domReference: Element | null;
	positionerElement: HTMLElement | null;
	open: boolean;
}

/**
 * Lets the positioner animate while a popup moves between detached triggers.
 *
 * The positioner is normally marked instant, so a hand-off from one trigger to
 * another would teleport. Clearing `instantType` for the duration of the move
 * lets it transition, and `trigger-change` is restored once the move finishes.
 *
 * The restoration is deferred until the move's animations finish, so it can
 * outlive the move that scheduled it. The trigger element is retained through
 * the exit transition, so a close alone does not change `domReference` and
 * nothing would otherwise re-run this effect to abort it — a popup that closes
 * and reopens on the same trigger mid-exit would inherit the stale callback and
 * lose its own transition. Closing therefore cancels the pending restoration
 * explicitly.
 *
 * Applying `trigger-change` to a closed popup is prevented separately, by the
 * stores' `instantType` selector, since a controlled `open={false}` commit
 * reaches the popup without passing through `setOpen`.
 */
export function useTriggerSwitchTransition(
	getParameters: () => UseTriggerSwitchTransitionParameters,
): void {
	const parameters = $derived(getParameters());
	const store = untrack(() => parameters.store);

	const previousTriggerRef: { current: Element | null } = { current: null };
	const pendingSwitchRef: { current: AbortController | null } = { current: null };
	const runOnceAnimationsFinish = useAnimationsFinished(() => parameters.positionerElement);

	useIsoLayoutEffect(
		() => {
			if (parameters.open) {
				return;
			}

			pendingSwitchRef.current?.abort();
			pendingSwitchRef.current = null;

			// `trigger-change` belongs to the open cycle that scheduled it. The selector
			// stops a closed popup from rendering it, but the value has to be dropped
			// too: a controlled reopen changes only `openProp`, so neither this effect
			// nor `setOpen` would run again to replace it, and the selector would start
			// exposing the old value against the new cycle.
			if (store.state.instantType === 'trigger-change') {
				store.set('instantType', undefined);
			}
		},
		() => [parameters.open],
	);

	useIsoLayoutEffect(
		() => {
			const currentTrigger = parameters.domReference;
			const previousTrigger = previousTriggerRef.current;

			if (currentTrigger) {
				previousTriggerRef.current = currentTrigger;
			}

			if (!previousTrigger || !currentTrigger || currentTrigger === previousTrigger) {
				return undefined;
			}

			// The trigger element can also change while the popup is closing, when a
			// trigger is replaced by a new element. There is no move to animate, and
			// the cancellation effect above has already run for this commit, so a
			// restoration scheduled here would survive into whatever opens next.
			if (!store.select('open')) {
				return undefined;
			}

			store.set('instantType', undefined);

			const abortController = new AbortController();
			pendingSwitchRef.current = abortController;

			runOnceAnimationsFinish(() => {
				// The abort above covers a committed close, but the animations can finish
				// in the same frame the close commits. Writing `trigger-change` then would
				// leave stale state behind for the next open to inherit.
				if (store.select('open')) {
					store.set('instantType', 'trigger-change');
				}
			}, abortController.signal);

			return () => {
				abortController.abort();
			};
		},
		() => [parameters.domReference],
	);
}
