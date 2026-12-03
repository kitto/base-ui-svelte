// Ported from mui/base-ui packages/react/src/switch/root/SwitchRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { SwitchRootState } from '../../../../switch/types.js';

export type SwitchRootContext = SwitchRootState;

const SwitchRootContextKey = Symbol('SwitchRootContext');

export function setSwitchRootContext(value: SwitchRootContext) {
	setContext(SwitchRootContextKey, value);
}

export function useSwitchRootContext() {
	const context = getContext<SwitchRootContext | undefined>(SwitchRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: SwitchRootContext is missing. Switch parts must be placed within <Switch.Root>.',
		);
	}

	return context;
}
