<!-- Ported from mui/base-ui packages/react/src/csp-provider/CSPProvider.tsx @ v1.9.0 -->
<script lang="ts">
	import { setCSPContext } from '../base/react/internals/csp-context/CSPContext.js';
	import type { CSPProviderProps } from './types.js';

	/**
	 * Provides a default Content Security Policy (CSP) configuration for Base UI components that
	 * require inline `<style>` or `<script>` tags.
	 *
	 * Documentation: [Base UI CSP Provider](https://base-ui.com/react/utils/csp-provider)
	 */
	let { children, nonce, disableStyleElements }: CSPProviderProps = $props();

	setCSPContext({
		get nonce() {
			return nonce;
		},
		get disableStyleElements() {
			return disableStyleElements;
		},
	});
</script>

{@render children?.()}
