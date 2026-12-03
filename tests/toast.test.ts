import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import ToastTest from './toast.test.svelte';

describe('Toast', () => {
	it('has no axe violations with an open toast', async () => {
		const user = userEvent.setup();
		render(ToastTest);
		await user.click(screen.getByTestId('trigger'));
		expect(await screen.findByTestId('toast')).toHaveTextContent('Saved');
		expect(await axe(document.body)).toHaveNoViolations();
	});
});
