// Ported from mui/base-ui packages/react/src/number-field/increment/NumberFieldIncrement.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, describe, it } from 'vitest';
import { NumberField } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	screen,
	fireEvent,
	svelte,
} from '../../utils/index.js';
import {
	CHANGE_VALUE_TICK_DELAY,
	START_AUTO_CHANGE_DELAY,
} from '../../../src/base/react/number-field/utils/constants.js';

// Mirrors the touch settle delay in `usePressAndHold`.
const TOUCH_TIMEOUT = 50;

describe('<NumberField.Increment />', () => {
	const { render, clock } = createRenderer();

	describeConformance(NumberField.Increment, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<NumberField.Root>
				<Part {...partProps} bind:ref />
			</NumberField.Root>
		`,
	}));

	describe('press and hold', () => {
		clock.withFakeTimers();

		const TestNumberField = svelte`
			<NumberField.Root defaultValue={0}>
				<NumberField.Increment />
				<NumberField.Input />
			</NumberField.Root>
		`;

		it('stops the hold on release when an ancestor stops pointerup propagation', async () => {
			await render(
				svelte`
						<div onpointerup={(event) => event.stopPropagation()}>
							<NumberField.Root defaultValue={0}>
								<NumberField.Increment />
								<NumberField.Input />
							</NumberField.Root>
						</div>
				`,
			);

			const button = screen.getByRole('button');
			const input = screen.getByRole('textbox');

			fireEvent.pointerDown(button, { pointerType: 'mouse' });

			expect(input).toHaveValue('1');

			fireEvent.pointerUp(button, { pointerType: 'mouse' });
			fireEvent.mouseUp(button);

			await clock.tick(START_AUTO_CHANGE_DELAY);
			await clock.tick(CHANGE_VALUE_TICK_DELAY);
			await clock.tick(CHANGE_VALUE_TICK_DELAY);

			expect(input).toHaveValue('1');
		});

		it('starts the hold once a touch press settles and ignores the compatibility click', async () => {
			await render(TestNumberField);

			const input = screen.getByRole('textbox');
			const increment = screen.getByRole('button', { name: 'Increase' });

			fireEvent.touchStart(increment);
			fireEvent.pointerDown(increment, { pointerType: 'touch' });

			expect(input).toHaveValue('0');

			await clock.tick(TOUCH_TIMEOUT);

			expect(input).toHaveValue('1');

			await clock.tick(START_AUTO_CHANGE_DELAY);
			await clock.tick(CHANGE_VALUE_TICK_DELAY);
			await clock.tick(CHANGE_VALUE_TICK_DELAY);

			expect(input).toHaveValue('3');

			fireEvent.pointerUp(increment, { pointerType: 'touch' });
			fireEvent.touchEnd(increment);
			fireEvent.click(increment, { detail: 1 });

			await clock.tick(CHANGE_VALUE_TICK_DELAY);

			expect(input).toHaveValue('3');
		});

		it('does not start the hold when the touch moves like a scroll', async () => {
			await render(TestNumberField);

			const input = screen.getByRole('textbox');
			const increment = screen.getByRole('button', { name: 'Increase' });

			fireEvent.touchStart(increment);
			fireEvent.pointerDown(increment, { pointerType: 'touch', clientX: 0, clientY: 0 });
			fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 0, clientY: 20 });

			await clock.tick(TOUCH_TIMEOUT);
			await clock.tick(START_AUTO_CHANGE_DELAY);
			await clock.tick(CHANGE_VALUE_TICK_DELAY);

			expect(input).toHaveValue('0');
		});

		it('treats a touch press with several small moves as a tap', async () => {
			await render(TestNumberField);

			const input = screen.getByRole('textbox');
			const increment = screen.getByRole('button', { name: 'Increase' });

			fireEvent.touchStart(increment);
			fireEvent.pointerDown(increment, { pointerType: 'touch', clientX: 0, clientY: 0 });
			fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 1, clientY: 0 });
			fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 2, clientY: 0 });
			fireEvent.pointerMove(increment, { pointerType: 'touch', clientX: 3, clientY: 0 });

			await clock.tick(TOUCH_TIMEOUT);
			await clock.tick(START_AUTO_CHANGE_DELAY);

			expect(input).toHaveValue('0');

			fireEvent.pointerUp(increment, { pointerType: 'touch' });
			fireEvent.touchEnd(increment);
			fireEvent.click(increment, { detail: 1 });

			expect(input).toHaveValue('1');
		});
	});

	it('places the caret at the end of the input when a mouse press focuses it', async () => {
		await render(
			svelte`
					<NumberField.Root defaultValue={100}>
						<NumberField.Increment />
						<NumberField.Input />
					</NumberField.Root>
			`,
		);

		const button = screen.getByRole('button');
		const input = screen.getByRole<HTMLInputElement>('textbox');

		fireEvent.pointerDown(button, { pointerType: 'mouse', button: 0 });

		expect(document.activeElement).toBe(input);
		expect(input.selectionStart).toBe(input.value.length);
		expect(input.selectionEnd).toBe(input.value.length);
	});

	describe('prop: snapOnStep', () => {
		it('should increment by exact step without rounding when snapOnStep is false', async () => {
			await render(
				svelte`
						<NumberField.Root defaultValue={2.7} step={2} snapOnStep={false}>
							<NumberField.Increment />
							<NumberField.Input />
						</NumberField.Root>
				`,
			);

			const button = screen.getByRole('button');
			fireEvent.click(button);

			expect(screen.getByRole('textbox')).toHaveValue((4.7).toLocaleString());
		});

		it('should snap on increment when snapOnStep is true', async () => {
			await render(
				svelte`
						<NumberField.Root defaultValue={1.3} snapOnStep>
							<NumberField.Increment />
							<NumberField.Input />
						</NumberField.Root>
				`,
			);

			const button = screen.getByRole('button');
			fireEvent.click(button);

			expect(screen.getByRole('textbox')).toHaveValue('2');

			fireEvent.input(screen.getByRole('textbox'), { target: { value: '1.9' } });
			fireEvent.click(button);

			expect(screen.getByRole('textbox')).toHaveValue('2');

			fireEvent.input(screen.getByRole('textbox'), { target: { value: '-0.2' } });
			fireEvent.click(button);

			expect(screen.getByRole('textbox')).toHaveValue('0');
		});

		it('should increment with respect to the min value', async () => {
			await render(
				svelte`
						<NumberField.Root defaultValue={1} min={1} step={2} snapOnStep>
							<NumberField.Increment />
							<NumberField.Input />
						</NumberField.Root>
				`,
			);

			const button = screen.getByRole('button');
			const input = screen.getByRole('textbox');

			fireEvent.click(button);
			expect(input).toHaveValue('3');

			fireEvent.click(button);
			expect(input).toHaveValue('5');

			fireEvent.input(input, { target: { value: '1.112' } });
			fireEvent.click(button);
			expect(input).toHaveValue('3');

			fireEvent.input(input, { target: { value: '0.999' } });
			fireEvent.click(button);
			expect(input).toHaveValue('1');
		});
	});
});
