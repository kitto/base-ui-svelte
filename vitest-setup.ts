import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { toHaveNoViolations } from './tests/utils/axe.js';
import { toBeInaccessible, toBeVisible } from './tests/utils/matchers.js';
import { resetAnimationFrameScheduler } from './src/base/utils/useAnimationFrame.js';
import { reset as resetLoggedMessages } from './src/base/utils/createLogOnce.js';

expect.extend({ toHaveNoViolations, toBeInaccessible, toBeVisible });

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

// Like Base UI's setup (via @mui/internal-test-utils), a test fails on a console warning or error
// it did not expect. A test that expects one spies on the console method, which replaces this
// recorder for that test. Svelte's runtime warnings (`derived_inert` and friends) land here too.
const unexpectedConsoleCalls: string[] = [];
for (const method of ['warn', 'error'] as const) {
	const original = console[method].bind(console);
	console[method] = (...args: unknown[]) => {
		unexpectedConsoleCalls.push(`console.${method}: ${args.map(String).join(' ')}`);
		original(...args);
	};
}

// Not in Base UI's setup. Tests fire synthetic hover events and then yield to the browser, where
// Chromium can also deliver real `mouseenter` events if the real pointer (left by an earlier
// test's real hover) rests over a new trigger. That reopened hover popups in CI. Each test starts
// with the pointer in the viewport's corner, away from rendered content.
const isJSDOM = typeof window !== 'undefined' && window.navigator?.userAgent?.includes('jsdom');
beforeEach(async () => {
	if (isJSDOM) return;
	const { userEvent } = await import('vitest/browser');
	await userEvent.hover(document.documentElement, {
		position: { x: window.innerWidth - 1, y: window.innerHeight - 1 },
		force: true,
	});
});

afterEach(async () => {
	cleanup();
	// Unmounting runs cleanups that Base UI defers by a 0ms timeout (the scroll lock release, for
	// one). Let them land so they don't leak into the next test.
	if (!vi.isFakeTimers()) await new Promise((resolve) => setTimeout(resolve, 0));
	vi.resetAllMocks();
	globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	resetAnimationFrameScheduler();
	// As Base UI's test setup: each test sees its own once-only warnings and errors.
	resetLoggedMessages();
	if (unexpectedConsoleCalls.length > 0) {
		const calls = unexpectedConsoleCalls.splice(0);
		throw new Error(`Unexpected console output:\n${calls.join('\n')}`);
	}
});
