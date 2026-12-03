import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from './utils/axe.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DrawerTest from './drawer.test.svelte';

describe('Drawer', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('does not start dismiss swipe from Close or Content mouse pointerdown', async () => {
		const user = userEvent.setup();
		render(DrawerTest);
		await user.click(screen.getByTestId('trigger'));

		const popup = screen.getByTestId('popup');
		const close = screen.getByTestId('close');
		const content = screen.getByTestId('content');

		close.dispatchEvent(
			new PointerEvent('pointerdown', {
				bubbles: true,
				button: 0,
				pointerId: 1,
				clientX: 10,
				clientY: 10,
				pointerType: 'touch',
			}),
		);
		expect(popup).not.toHaveAttribute('data-swiping');

		content.dispatchEvent(
			new PointerEvent('pointerdown', {
				bubbles: true,
				button: 0,
				pointerId: 2,
				clientX: 20,
				clientY: 20,
				pointerType: 'mouse',
			}),
		);
		expect(popup).not.toHaveAttribute('data-swiping');
	});

	it('locks document scroll while open', async () => {
		const user = userEvent.setup();
		render(DrawerTest);

		await user.click(screen.getByTestId('trigger'));
		await waitFor(() => {
			const html = document.documentElement;
			const body = document.body;
			const locked =
				html.style.overflow === 'hidden' ||
				html.style.overflowY === 'hidden' ||
				body.style.overflow === 'hidden' ||
				body.style.overflowY === 'hidden' ||
				html.hasAttribute('data-base-ui-scroll-locked');
			expect(locked).toBe(true);
		});

		await user.click(screen.getByTestId('close'));
		await waitFor(() => {
			expect(screen.queryByTestId('popup')).toBeNull();
			expect(document.documentElement.style.overflow).toBe('');
			expect(document.documentElement.style.overflowY).toBe('');
			expect(document.documentElement.style.overflowX).toBe('');
			expect(document.body.style.overflow).toBe('');
			expect(document.body.style.overflowY).toBe('');
			expect(document.documentElement.hasAttribute('data-base-ui-scroll-locked')).toBe(false);
		});
	});

	it('renders with snapPoints without error', async () => {
		const user = userEvent.setup();
		render(DrawerTest, { snapPoints: [0.5, 1] });
		await user.click(screen.getByTestId('trigger'));
		const popup = screen.getByTestId('popup');
		expect(popup).toBeInTheDocument();
		expect(popup.style.getPropertyValue('--drawer-swipe-strength')).toBe('1');
	});

	it('has no axe violations when open', async () => {
		const user = userEvent.setup();
		const { container } = render(DrawerTest);
		await user.click(screen.getByTestId('trigger'));
		expect(await axe(container)).toHaveNoViolations();
	});
});
