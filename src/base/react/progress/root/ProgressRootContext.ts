// Ported from mui/base-ui packages/react/src/progress/root/ProgressRootContext.tsx @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import type { ProgressRootState } from '../../../../progress/types.js';

export type ProgressRootContext = {
	readonly formattedValue: string;
	readonly percentageValue: number | null;
	readonly value: number | null;
	setLabelId: Dispatch<SetStateAction<string | undefined>>;
	readonly state: ProgressRootState;
};

const ProgressRootContextKey = Symbol('ProgressRootContext');

export function setProgressRootContext(value: ProgressRootContext) {
	setContext(ProgressRootContextKey, value);
}

export function useProgressRootContext() {
	const context = getContext<ProgressRootContext | undefined>(ProgressRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: ProgressRootContext is missing. Progress parts must be placed within <Progress.Root>.',
		);
	}

	return context;
}
