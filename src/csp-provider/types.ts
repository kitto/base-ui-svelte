// Ported from mui/base-ui packages/react/src/csp-provider/CSPProvider.tsx @ v1.9.0 (types)
import type { Snippet } from 'svelte';
import type { CSPContextValue } from '../base/react/internals/csp-context/CSPContext.js';

// oxlint-disable-next-line typescript/no-empty-object-type
export interface CSPProviderState {}

export interface CSPProviderProps {
	children?: Snippet | undefined;
	/**
	 * The nonce value to apply to inline `<style>` and `<script>` tags.
	 */
	nonce?: string | undefined;
	/**
	 * Whether inline `<style>` elements created by Base UI components should not be rendered. Instead, components must specify the CSS styles via custom class names or other methods.
	 * @default false
	 */
	disableStyleElements?: boolean | undefined;
}

/** base-ui-svelte's name for the context value. Kept for compatibility. */
export type CspContext = CSPContextValue;
/** base-ui-svelte's name for the provider props. Kept for compatibility. */
export type CspProviderProps = CSPProviderProps;
