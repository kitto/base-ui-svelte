import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from './utils/axe.js';
import { describe, expect, it } from 'vitest';
import SliderTest from './slider.test.svelte';

describe('Slider', () => {
	// TODO(needs-human): Base UI 1.9 puts the slider semantics on the thumb's nested `input[type="range"]`
	// (implicit `role="slider"`), not on the thumb element, and positions the indicator with `inset-inline-start`.
	// SliderThumb.test.ts (ARIA attributes) and SliderIndicator.test.ts cover both.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('exposes slider semantics and formatted value', () => {
		render(SliderTest);

		const thumb = screen.getByTestId('thumb');
		expect(thumb).toHaveAttribute('role', 'slider');
		expect(thumb).toHaveAttribute('aria-valuemin', '0');
		expect(thumb).toHaveAttribute('aria-valuemax', '100');
		expect(thumb).toHaveAttribute('aria-valuenow', '40');
		expect(thumb).toHaveAttribute('aria-orientation', 'horizontal');

		const label = screen.getByTestId('label');
		expect(thumb).toHaveAttribute('aria-labelledby', label.id);

		expect(screen.getByTestId('value')).toHaveTextContent('40');
		expect(screen.getByTestId('indicator')).toHaveStyle({
			left: '0%',
			width: '40%',
			height: '100%',
		});
	});

	// TODO(needs-human): Base UI 1.9 handles keys on the thumb's nested input, not the thumb element, so focusing the
	// thumb element no longer moves the value. SliderRoot.test.ts (`keyboard interactions`) covers the keys.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('adjusts value with arrow keys', async () => {
		const user = userEvent.setup();
		render(SliderTest);

		const thumb = screen.getByTestId('thumb');
		thumb.focus();
		await user.keyboard('{ArrowRight}');
		expect(thumb).toHaveAttribute('aria-valuenow', '41');
		await user.keyboard('{Home}');
		expect(thumb).toHaveAttribute('aria-valuenow', '0');
		await user.keyboard('{End}');
		expect(thumb).toHaveAttribute('aria-valuenow', '100');
	});

	// TODO(needs-human): Base UI 1.9 puts `aria-valuenow` on each thumb's nested input and positions the
	// indicator with `inset-inline-start`. SliderRoot.test.ts and SliderIndicator.test.ts cover range values.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('supports range values with two thumbs and an indicator between them', () => {
		render(SliderTest, { props: { value: [20, 60] } });

		const thumb0 = screen.getByTestId('thumb-0');
		const thumb1 = screen.getByTestId('thumb-1');
		expect(thumb0).toHaveAttribute('aria-valuenow', '20');
		expect(thumb0).toHaveAttribute('data-index', '0');
		expect(thumb1).toHaveAttribute('aria-valuenow', '60');
		expect(thumb1).toHaveAttribute('data-index', '1');

		expect(screen.getByTestId('value')).toHaveTextContent('20 – 60');
		expect(screen.getByTestId('indicator')).toHaveStyle({
			left: '20%',
			width: '40%',
			height: '100%',
		});
		expect(screen.getByTestId('slider')).toHaveAttribute('role', 'group');
	});

	// TODO(needs-human): Base UI 1.9 handles keys on the thumb's nested input, not the thumb element.
	// SliderRoot.test.ts (`prop: minStepsBetweenValues`, `keyboard interactions`) covers range keys.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('moves the focused range thumb with arrow keys without crossing', async () => {
		const user = userEvent.setup();
		render(SliderTest, { props: { value: [20, 60] } });

		const thumb0 = screen.getByTestId('thumb-0');
		const thumb1 = screen.getByTestId('thumb-1');

		thumb0.focus();
		await user.keyboard('{ArrowRight}');
		expect(thumb0).toHaveAttribute('aria-valuenow', '21');

		thumb1.focus();
		await user.keyboard('{ArrowLeft}');
		expect(thumb1).toHaveAttribute('aria-valuenow', '59');

		thumb0.focus();
		await user.keyboard('{End}');
		expect(thumb0).toHaveAttribute('aria-valuenow', '59');
	});

	// TODO(needs-human): Base UI 1.9 does not set `dir` on the root and handles keys on the thumb's nested input.
	// SliderRoot.test.ts (`rtl`) and SliderIndicator.test.ts (keyboard parity) cover right-to-left.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('flips horizontal arrow keys under DirectionProvider rtl', async () => {
		const user = userEvent.setup();
		render(SliderTest, {
			props: { value: 40, direction: 'rtl', withProvider: true },
		});

		const thumb = screen.getByTestId('thumb');
		expect(screen.getByTestId('slider')).toHaveAttribute('dir', 'rtl');
		thumb.focus();
		await user.keyboard('{ArrowLeft}');
		expect(thumb).toHaveAttribute('aria-valuenow', '41');
		await user.keyboard('{ArrowRight}');
		expect(thumb).toHaveAttribute('aria-valuenow', '40');
	});

	it('has no axe violations', async () => {
		const { container } = render(SliderTest);
		expect(await axe(container)).toHaveNoViolations();
	});

	it('has no axe violations for range', async () => {
		const { container } = render(SliderTest, { props: { value: [20, 60] } });
		expect(await axe(container)).toHaveNoViolations();
	});
});
