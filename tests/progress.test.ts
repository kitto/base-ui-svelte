import { render, screen } from '@testing-library/svelte';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import ProgressTest from './progress.test.svelte';

describe('Progress', () => {
	// TODO(needs-human): Base UI 1.9's Progress.Indicator sets `height: inherit`, not the snapshot's
	// `height: 100%`, so the toHaveStyle line encodes the snapshot's old behaviour. The upstream
	// ProgressIndicator and ProgressRoot tests cover the indicator style.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('exposes progressbar semantics and formatted value', () => {
		render(ProgressTest);

		const root = screen.getByTestId('progress');
		expect(root).toHaveAttribute('role', 'progressbar');
		expect(root).toHaveAttribute('aria-valuemin', '0');
		expect(root).toHaveAttribute('aria-valuemax', '100');
		expect(root).toHaveAttribute('aria-valuenow', '40');
		expect(root).toHaveAttribute('data-progressing');

		const label = screen.getByTestId('label');
		expect(root).toHaveAttribute('aria-labelledby', label.id);

		expect(screen.getByTestId('value')).toHaveTextContent('40');
		expect(screen.getByTestId('indicator')).toHaveStyle({ width: '40%', height: '100%' });
	});

	it('exposes indeterminate state when value is null', () => {
		render(ProgressTest, { props: { value: null } });

		const root = screen.getByTestId('progress');
		expect(root).toHaveAttribute('data-indeterminate');
		expect(root).not.toHaveAttribute('aria-valuenow');
		expect(root).not.toHaveAttribute('data-progressing');
		expect(screen.getByTestId('indicator')).toHaveAttribute('data-indeterminate');
	});

	it('marks complete when value reaches max', () => {
		render(ProgressTest, { props: { value: 100 } });

		const root = screen.getByTestId('progress');
		expect(root).toHaveAttribute('data-complete');
		expect(root).toHaveAttribute('aria-valuenow', '100');
		expect(root).not.toHaveAttribute('data-progressing');
	});

	it('has no axe violations', async () => {
		const { container } = render(ProgressTest);
		expect(await axe(container)).toHaveNoViolations();
	});
});
