// Ported from mui/base-ui packages/react/src/internals/labelable-provider/LabelableProvider.tsx @ v1.9.0
// Svelte: the provider is a hook. The part that wraps its element in `<LabelableProvider>` calls it
// first during init and gets the context back, since the part itself sits inside the provider.
import { useBaseUiId } from '../useBaseUiId.js';
import type { HTMLProps } from '../types.js';
import type { SetStateAction } from '../../../shims/react.js';
import {
	setLabelableContext,
	useLabelableContext,
	type LabelableContext,
} from './LabelableContext.js';

function apply<T>(action: SetStateAction<T>, prev: T): T {
	return typeof action === 'function' ? (action as (prev: T) => T)(prev) : action;
}

export function useLabelableProvider(generatedId?: string): LabelableContext {
	const defaultId = useBaseUiId(undefined, generatedId);

	let controlIdState = $state<string | null | undefined>(defaultId);
	let labelId = $state<string | undefined>();
	let messageIds = $state.raw<string[]>([]);

	// `undefined` only survives until the React 17 fallback id is assigned. Do not use `??`:
	// `null` deliberately suppresses `htmlFor`.
	const controlId = $derived(controlIdState === undefined ? defaultId : controlIdState);

	const registrations = new Map<symbol, string | null>();

	const parent = useLabelableContext();

	function registerControlId(source: symbol, nextId: string | null | undefined) {
		if (nextId === undefined) {
			registrations.delete(source);
		} else {
			registrations.set(source, nextId);
		}

		const prev = controlIdState;
		controlIdState = (() => {
			if (registrations.size === 0) {
				// A hidden subtree (React Activity, a re-suspending Suspense) destroys effects but keeps
				// its DOM, so preserve its selected control.
				return prev;
			}

			let nextControlId: string | null | undefined;

			for (const id of registrations.values()) {
				// Keep the current selection while it is still registered, so rapid unmount/remount
				// cycles don't churn it.
				if (id === prev) {
					return prev;
				}

				if (nextControlId === undefined) {
					nextControlId = id;
				}
			}

			return nextControlId;
		})();
	}

	function resetControlId() {
		if (registrations.size === 0) {
			controlIdState = defaultId;
		}
	}

	function getDescriptionProps(externalProps: HTMLProps) {
		const ids: string[] = externalProps['aria-describedby']
			? String(externalProps['aria-describedby']).split(' ')
			: [];
		ids.push(...parent.messageIds, ...messageIds);

		return {
			...externalProps,
			'aria-describedby': Array.from(new Set(ids)).join(' ') || undefined,
		};
	}

	const context: LabelableContext = {
		get controlId() {
			return controlId;
		},
		registerControlId,
		resetControlId,
		get labelId() {
			return labelId;
		},
		setLabelId(action) {
			labelId = apply(action, labelId);
		},
		get messageIds() {
			return messageIds;
		},
		setMessageIds(action) {
			messageIds = apply(action, messageIds);
		},
		getDescriptionProps,
	};

	setLabelableContext(context);
	return context;
}
