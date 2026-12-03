// Ported from mui/base-ui packages/react/src/internals/labelable-provider/useLabelableId.ts @ v1.9.0
// Svelte: the parameters are a getter and the result is a getter. Call during component init.
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { NOOP } from '../../../utils/empty.js';
import { useBaseUiId } from '../useBaseUiId.js';
import { FALLBACK_CONTROL_ID, useLabelableContext } from './LabelableContext.js';

export function useLabelableId(
	params: () => UseLabelableIdParameters = () => ({}),
	generatedId?: string,
): () => UseLabelableIdReturnValue {
	const context = useLabelableContext();
	const { registerControlId } = context;

	// Deliberately not seeded with `id`: on React 17 the seed would stick around after the
	// `id` prop is removed, leaving the control on a stale id forever.
	const defaultId = useBaseUiId(undefined, generatedId);

	const controlSource = Symbol();
	let hasRegistered = false;
	let hadExplicitId = false;

	function unregisterControlId() {
		if (!hasRegistered || registerControlId === NOOP) {
			return;
		}

		hasRegistered = false;
		registerControlId(controlSource, undefined);
	}

	const id = $derived(params().id);
	const enabled = $derived(params().enabled ?? true);

	useIsoLayoutEffect(
		() => {
			if (!enabled || registerControlId === NOOP) {
				unregisterControlId();
				return undefined;
			}

			let nextId: string | null | undefined;

			if (id !== undefined) {
				hadExplicitId = true;
				nextId = id;
			} else if (hadExplicitId) {
				nextId = defaultId;
			} else {
				// An id-less replacement must claim the provider's fallback so a previously registered
				// explicit id is not retained after its control unmounts.
				// PORT: upstream calls `resetControlId()`, which only works once the outgoing control has
				// unregistered. A swap with an outro keeps that control mounted (React never does), so the
				// reset found it still registered, did nothing, and its explicit id outlived it. A fallback
				// claim yields to explicit ids while they stay registered and takes over once they leave.
				hasRegistered = true;
				registerControlId(controlSource, FALLBACK_CONTROL_ID);
				return undefined;
			}

			// Either the control never had an explicit `id`, or React 17 has not assigned the
			// fallback id yet. Neither is worth registering.
			if (nextId === undefined) {
				unregisterControlId();
				return undefined;
			}

			hasRegistered = true;
			registerControlId(controlSource, nextId);

			return undefined;
		},
		() => [id, enabled],
	);

	// Unregistering in the layout phase, not a passive effect: a replacement control's layout
	// effect would otherwise run first and still see the outgoing control's registration.
	useIsoLayoutEffect(
		() => unregisterControlId,
		() => [],
	);

	// The provider's id wins until registration runs: the label renders `htmlFor` from the
	// provider's pre-registration state, so preempting it with an explicit `id` here would
	// leave the pair unassociated in server-rendered markup.
	const result = $derived((enabled ? context.controlId : undefined) ?? id ?? defaultId);
	return () => result;
}

export interface UseLabelableIdParameters {
	/**
	 * The control's `id`. Pass `null` for a control that takes its name from `aria-labelledby`
	 * instead, so that the label omits `htmlFor`.
	 */
	id?: string | null | undefined;
	/**
	 * Whether the control owns the label association of its labelable scope.
	 * @default true
	 */
	enabled?: boolean | undefined;
}

export type UseLabelableIdReturnValue = string;

export interface UseLabelableIdState {}
