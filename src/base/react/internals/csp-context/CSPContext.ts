// Ported from mui/base-ui packages/react/src/internals/csp-context/CSPContext.tsx @ v1.9.0
// Svelte: the context value is an object with getters, so readers see the provider's current props.
import { getContext, hasContext, setContext } from 'svelte';
import { CSP_CONTEXT } from '../../../../internal/context-keys.js';

export interface CSPContextValue {
	readonly nonce?: string | undefined;
	readonly disableStyleElements?: boolean | undefined;
}

const DEFAULT_CSP_CONTEXT_VALUE: CSPContextValue = {
	disableStyleElements: false,
};

export function setCSPContext(value: CSPContextValue) {
	setContext(CSP_CONTEXT, value);
}

export function useCSPContext(): CSPContextValue {
	return hasContext(CSP_CONTEXT)
		? getContext<CSPContextValue>(CSP_CONTEXT)
		: DEFAULT_CSP_CONTEXT_VALUE;
}
