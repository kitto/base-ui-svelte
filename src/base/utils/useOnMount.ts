// Svelte shim for mui/base-ui packages/utils/src/useOnMount.ts @ v1.9.0
import { onMount } from 'svelte';

/** Runs `fn` after mount; its return value runs on destroy. Call during component init. */
export function useOnMount(fn: () => void | (() => void)) {
	onMount(fn);
}
