import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import NavigationMenuTest from './navigation-menu.test.svelte';

describe('NavigationMenu', () => {
	it('renders top-level links without a popup', () => {
		render(NavigationMenuTest);
		const link = screen.getByTestId('docs-link');
		expect(link.tagName).toBe('A');
		expect(link).toHaveAttribute('href', '/docs');
		expect(screen.queryByTestId('popup')).toBeNull();
	});

	it('has no axe violations when open', async () => {
		const user = userEvent.setup();
		const { container } = render(NavigationMenuTest);
		await user.click(screen.getByTestId('products-trigger'));
		expect(await axe(container)).toHaveNoViolations();
	});
});
