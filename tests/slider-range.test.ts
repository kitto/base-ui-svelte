import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import SliderRangeTest from './slider-range.test.svelte';

describe('Slider range', () => {
	// TODO(needs-human): Base UI 1.9 puts `aria-valuenow` on each thumb's nested input and positions the
	// indicator with `inset-inline-start`. SliderRoot.test.ts and SliderIndicator.test.ts cover range values.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('renders two thumbs and spans the indicator between them', () => {
		render(SliderRangeTest);

		const minThumb = screen.getByTestId('thumb-min');
		const maxThumb = screen.getByTestId('thumb-max');
		expect(minThumb).toHaveAttribute('aria-valuenow', '20');
		expect(maxThumb).toHaveAttribute('aria-valuenow', '60');
		expect(screen.getByTestId('value')).toHaveTextContent('20 – 60');
		expect(screen.getByTestId('indicator')).toHaveStyle({
			left: '20%',
			width: '40%',
			height: '100%',
		});
	});

	// TODO(needs-human): Base UI 1.9 handles keys on the thumb's nested input, not the thumb element.
	// SliderRoot.test.ts (`keyboard interactions`) covers range keys.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('updates the focused thumb with keyboard', async () => {
		const user = userEvent.setup();
		render(SliderRangeTest);

		const minThumb = screen.getByTestId('thumb-min');
		const maxThumb = screen.getByTestId('thumb-max');

		minThumb.focus();
		await user.keyboard('{ArrowRight}');
		expect(minThumb).toHaveAttribute('aria-valuenow', '21');
		expect(maxThumb).toHaveAttribute('aria-valuenow', '60');

		maxThumb.focus();
		await user.keyboard('{ArrowLeft}');
		expect(maxThumb).toHaveAttribute('aria-valuenow', '59');
		expect(minThumb).toHaveAttribute('aria-valuenow', '21');
	});

	it('has no axe violations', async () => {
		const { container } = render(SliderRangeTest);
		expect(await axe(container)).toHaveNoViolations();
	});
});
