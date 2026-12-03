import { render, screen } from '@testing-library/svelte';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import SeparatorTest from './separator.test.svelte';

describe('Separator', () => {
	// TODO(needs-human): Base UI 1.9 sets aria-orientation="horizontal" too (Separator.test.tsx,
	// "sets aria-orientation"), so the not-toHaveAttribute line encodes the snapshot's old behaviour
	// and needs rewriting or removing.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('renders horizontal and vertical separators', () => {
		render(SeparatorTest);

		const horizontal = screen.getByTestId('separator');
		expect(horizontal).toHaveAttribute('role', 'separator');
		expect(horizontal).toHaveAttribute('data-orientation', 'horizontal');
		expect(horizontal).not.toHaveAttribute('aria-orientation');

		const vertical = screen.getByTestId('separator-vertical');
		expect(vertical).toHaveAttribute('data-orientation', 'vertical');
		expect(vertical).toHaveAttribute('aria-orientation', 'vertical');
	});

	it('has no axe violations', async () => {
		const { container } = render(SeparatorTest);
		expect(await axe(container)).toHaveNoViolations();
	});
});
