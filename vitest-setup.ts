import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach, expect, vi } from 'vitest';
import { toHaveNoViolations } from './tests/utils/axe.js';
import { toBeInaccessible } from './tests/utils/matchers.js';
import { resetAnimationFrameScheduler } from './src/base/utils/useAnimationFrame.js';

expect.extend({ toHaveNoViolations, toBeInaccessible });

// Vitest's browser mode replaces `process.env.NODE_ENV` reads at build time but has no global
// `process`, so Base UI tests that save and restore NODE_ENV would throw on the write.
(globalThis as { process?: unknown }).process ??= { env: { NODE_ENV: 'test' } };

// Mirrors mui/base-ui test/setupVitest.ts: animations are off unless a test turns them on, and
// jsdom's requestAnimationFrame runs on a timer.
globalThis.BASE_UI_ANIMATIONS_DISABLED = true;

if (typeof window !== 'undefined' && window.navigator?.userAgent?.includes('jsdom')) {
	globalThis.requestAnimationFrame = (cb) => {
		setTimeout(() => cb(0), 0);
		return 0;
	};
}

afterEach(() => {
	cleanup();
	vi.resetAllMocks();
	globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	resetAnimationFrameScheduler();
});
