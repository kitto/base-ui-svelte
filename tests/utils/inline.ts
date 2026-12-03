import type { Component } from 'svelte';

/**
 * Declares an inline Svelte component in a test file. The `inline-svelte` Vite plugin replaces
 * every call at build time, so this function only runs when the plugin is missing.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function svelte(_strings: TemplateStringsArray): Component<any> {
	throw new Error(
		'svelte`` needs the inline-svelte Vite plugin (tests/utils/vite-plugin-inline-svelte.ts).',
	);
}
