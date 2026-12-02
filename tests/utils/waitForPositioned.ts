// Ported from mui/base-ui packages/react/test/waitForPositioned.ts @ v1.9.0
import { expect } from 'vitest';
import { waitFor } from './index.js';

export async function waitForPositioned(positioner: HTMLElement) {
	await waitFor(() => {
		expect(positioner.style.opacity).not.toBe('0');
	});
	await waitFor(() => {
		expect(positioner).toBeVisible();
	});
}
