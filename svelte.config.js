import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/vite-plugin-svelte').SvelteConfig} */
const config = {
	preprocess: vitePreprocess(),
	compilerOptions: {
		runes: true,
	},
	vitePlugin: {
		// Runes mode is forced for our own files only. Dependencies (testing-library's
		// legacy wrapper, for example) compile in whatever mode they declare.
		dynamicCompileOptions({ filename }) {
			if (filename.includes('/node_modules/')) return { runes: undefined };
			return undefined;
		},
	},
};

export default config;
