// Ported from mui/base-ui packages/react/src/internals/useOpenChangeComplete.tsx @ v1.9.0
// Svelte: parameters are read through a getter so the effect tracks them. Call during init.
import { untrack } from 'svelte';
import { useAnimationsFinished, type ElementSource } from './useAnimationsFinished.js';

export interface UseOpenChangeCompleteParameters {
	enabled?: boolean | undefined;
	open?: boolean | undefined;
	ref: ElementSource;
	batch?: boolean | undefined;
	onComplete: () => void;
}

export function useOpenChangeComplete(getParameters: () => UseOpenChangeCompleteParameters) {
	const initial = untrack(getParameters);
	const runOnceAnimationsFinish = useAnimationsFinished(
		() => {
			const ref = getParameters().ref;
			return typeof ref === 'function' ? ref() : ref && 'current' in ref ? ref.current : ref;
		},
		() => Boolean(getParameters().open),
		initial.batch ?? false,
	);

	$effect(() => {
		const { enabled = true, open } = getParameters();
		void open;
		if (!enabled) return undefined;
		const abortController = new AbortController();
		untrack(() => {
			runOnceAnimationsFinish(() => getParameters().onComplete(), abortController.signal);
		});
		return () => abortController.abort();
	});
}
