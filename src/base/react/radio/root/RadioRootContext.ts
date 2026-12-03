// Ported from mui/base-ui packages/react/src/radio/root/RadioRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { RadioRootState } from '../../../../radio/types.js';

export type RadioRootContext = RadioRootState;

const RadioRootContextKey = Symbol('RadioRootContext');

export function setRadioRootContext(value: RadioRootContext) {
	setContext(RadioRootContextKey, value);
}

export function useRadioRootContext() {
	const value = getContext<RadioRootContext | undefined>(RadioRootContextKey);
	if (value === undefined) {
		throw new Error(
			'Base UI: RadioRootContext is missing. Radio parts must be placed within <Radio.Root>.',
		);
	}

	return value;
}
