import { render, screen } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import DialogTest from '../dialog.test.svelte';

describe('browser smoke', () => {
	it('runs in a real browser with layout', async () => {
		render(DialogTest);
		const trigger = screen.getByRole('button', { name: /open/i });
		expect(trigger.getBoundingClientRect().width).toBeGreaterThan(0);
		await userEvent.click(trigger);
		expect(await screen.findByRole('dialog')).toBeVisible();
	});
});
