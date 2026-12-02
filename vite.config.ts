import { svelte } from '@sveltejs/vite-plugin-svelte';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { inlineSvelte } from './tests/utils/vite-plugin-inline-svelte.js';

// Two projects run the same test files:
//   unit     jsdom, fast, what Base UI's own suite runs by default
//   browser  real Chromium through Playwright, for focus, pointer, layout and timing
// Tests that only make sense in one of them guard with `isJSDOM` from tests/utils/env.ts.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
	plugins: [inlineSvelte(), svelte()],
	resolve: {
		conditions: ['browser'],
	},
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: 'unit',
					environment: 'jsdom',
					environmentOptions: { jsdom: { pretendToBeVisual: true, url: 'http://localhost' } },
					setupFiles: ['./vitest-setup.ts'],
					include: ['tests/**/*.test.ts'],
					exclude: ['tests/**/*.browser.test.ts'],
				},
			},
			{
				extends: true,
				test: {
					name: 'browser',
					setupFiles: ['./vitest-setup.ts'],
					// SNAPSHOT_IN_BROWSER=1 also runs the inherited base-ui-svelte suite in Chromium.
					include: process.env.SNAPSHOT_IN_BROWSER
						? ['tests/*.test.ts']
						: [
								'tests/base-ui/**/*.test.ts',
								'tests/conformance/**/*.test.ts',
								'tests/**/*.browser.test.ts',
							],
					browser: {
						enabled: true,
						headless: true,
						screenshotFailures: false,
						provider: playwright({
							launchOptions: executablePath ? { executablePath } : {},
							contextOptions: { timezoneId: 'UTC' },
						}),
						instances: [{ browser: 'chromium' }],
					},
				},
			},
		],
		env: { VITEST: 'true' },
		retry: process.env.CI ? 1 : 0,
	},
});
