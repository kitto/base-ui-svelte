// base-ui-svelte helper, kept for compatibility. Base UI reads the nonce through its CSP context.
import { useCSPContext } from '../base/react/internals/csp-context/CSPContext.js';

/**
 * Reads the CSP nonce from the nearest CSPProvider, if any.
 */
export function useNonce(): string | undefined {
	return useCSPContext().nonce;
}
