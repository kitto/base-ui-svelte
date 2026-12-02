// Ported from mui/base-ui packages/react/test/resetBrowserPointer.ts @ v1.9.0
import { isJSDOM } from './index.js';

/**
 * Resets the Playwright/WebDriver pointer state that persists between browser tests.
 */
export async function resetBrowserPointer() {
	if (!isJSDOM) {
		const { userEvent } = await import('vitest/browser');
		await userEvent.unhover(document.body);
	}
}
