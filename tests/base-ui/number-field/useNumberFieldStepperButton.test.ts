// Ported from mui/base-ui packages/react/src/number-field/root/useNumberFieldStepperButton.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, vi, describe, it } from 'vitest';
import { NumberField } from '../../../src/index.js';
import { createRenderer, screen, fireEvent, act, isJSDOM, svelte } from '../../utils/index.js';
import type { Component } from 'svelte';
import type {
	NumberFieldRootChangeEventDetails,
	NumberFieldRootProps,
} from '../../../src/index.js';
import {
	CHANGE_VALUE_TICK_DELAY,
	START_AUTO_CHANGE_DELAY,
} from '../../../src/base/react/number-field/utils/constants.js';

interface StepperCase {
	name: string;
	Stepper: Component<any>;
	label: string;
	/**
	 * Displayed values after 1, 2, 4 and 5 steps from `defaultValue={0}`.
	 */
	steps: { 1: string; 2: string; 4: string; 5: string };
	/**
	 * Displayed value after one step from the dirty text `100`.
	 */
	fromDirty100: string;
	/**
	 * Values after one and two steps from `1.23456`.
	 */
	fromFractional: [number, number];
	/**
	 * Root props one step short of the boundary the stepper moves toward, and that boundary.
	 */
	boundary: { props: NumberFieldRootProps; value: number };
	/**
	 * `onValueChange` values when the dirty text `100` is synced and stepped but every change is
	 * canceled.
	 */
	canceledDirtyStepValues: number[];
	/**
	 * Value after one step from the dirty text `7` with `step={2}` and `snapOnStep`.
	 */
	snappedDirtyStep: number;
}

const cases: StepperCase[] = [
	{
		name: 'NumberField.Increment',
		Stepper: NumberField.Increment,
		label: 'Increase',
		steps: { 1: '1', 2: '2', 4: '4', 5: '5' },
		fromDirty100: '101',
		fromFractional: [2.23456, 3.23456],
		boundary: { props: { defaultValue: 9, max: 10 }, value: 10 },
		canceledDirtyStepValues: [100, 100, 1],
		snappedDirtyStep: 8,
	},
	{
		name: 'NumberField.Decrement',
		Stepper: NumberField.Decrement,
		label: 'Decrease',
		steps: { 1: '-1', 2: '-2', 4: '-4', 5: '-5' },
		fromDirty100: '99',
		fromFractional: [0.23456, -0.76544],
		boundary: { props: { defaultValue: -9, min: -10 }, value: -10 },
		canceledDirtyStepValues: [100, 100, -1],
		snappedDirtyStep: 6,
	},
];

describe('useNumberFieldStepperButton', () => {
	const { render, clock } = createRenderer();

	describe.each(cases)(
		'<$name />',
		({
			Stepper,
			label,
			steps,
			fromDirty100,
			fromFractional,
			boundary,
			canceledDirtyStepValues,
			snappedDirtyStep,
		}) => {
			describe('ARIA attributes', () => {
				it(`has the ${label} label`, async () => {
					await render(
						svelte`
								<script lang="ts">let { Stepper } = $props();</script>
								<NumberField.Root>
									<Stepper />
								</NumberField.Root>
						`,
						{ props: { Stepper } },
					);
					expect(screen.getByRole('button')).toHaveAccessibleName(label);
				});

				it('exposes aria-controls on the stepper', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} readOnly />
					`,
						{ props: { Stepper } },
					);
					const input = screen.getByRole('textbox');
					expect(screen.getByRole('button')).toHaveAttribute('aria-controls', input.id);
				});
			});

			describe('click', () => {
				it('seeds an empty field with 0', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} defaultValue={undefined} />
					`,
						{ props: { Stepper } },
					);
					fireEvent.click(screen.getByRole('button'));
					expect(screen.getByRole('textbox')).toHaveValue('0');
				});

				it('steps once from defaultValue=0', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);
					fireEvent.click(screen.getByRole('button'));
					expect(screen.getByRole('textbox')).toHaveValue(steps[1]);
				});

				it('seeds an empty fully-negative range in range on the first step', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} defaultValue={undefined} min={-10} max={-5} />
					`,
						{ props: { Stepper } },
					);
					fireEvent.click(screen.getByRole('button'));
					// The first step on an empty field seeds the in-range value nearest 0 (the max here),
					// whatever the direction.
					expect(screen.getByRole('textbox')).toHaveValue('-5');
				});

				it('seeds an empty field in range without directional snapping', async () => {
					await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
								<TestNumberField {Stepper} defaultValue={undefined} min={-10} max={-5} step={2} snapOnStep />
						`,
						{ props: { Stepper } },
					);
					fireEvent.click(screen.getByRole('button'));
					// The seed isn't a step from a previous value, so it must not be directionally snapped
					// (which would land on -6 or -4 clamped to -5 depending on direction).
					expect(screen.getByRole('textbox')).toHaveValue('-5');
				});

				it('only calls onValueChange once per step', async () => {
					const handleValueChange = vi.fn();
					const { user } = await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, handleValueChange } = $props();</script>
								<TestNumberField {Stepper} defaultValue={undefined} onValueChange={handleValueChange} />
						`,
						{ props: { Stepper, handleValueChange } },
					);

					const button = screen.getByRole('button');

					await user.click(button);
					expect(handleValueChange.mock.calls.length).toBe(1);

					await user.click(button);
					expect(handleValueChange.mock.calls.length).toBe(2);
				});

				it('steps from the value set by an external controlled update', async () => {
					const Controlled = svelte`
						<script lang="ts">
							let { Stepper } = $props();
							let value = $state<number | null>(null);
						</script>
						<NumberField.Root {value} onValueChange={(next) => (value = next)}>
							<NumberField.Input />
							<Stepper />
							<button onclick={() => (value = 1.23456)}>external</button>
						</NumberField.Root>
					`;

					const { user } = await render(Controlled, { props: { Stepper } });
					const input = screen.getByRole('textbox');

					await user.click(screen.getByText('external'));
					expect(input).toHaveValue((1.23456).toLocaleString());

					await user.click(screen.getByLabelText(label));
					expect(input).toHaveValue(fromFractional[0].toLocaleString());
				});

				it('steps uncontrolled defaultValue from numeric state, not rounded display text', async () => {
					const onValueChange = vi.fn();

					const { user } = await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, onValueChange } = $props();</script>
								<TestNumberField {Stepper} defaultValue={1.23456} {onValueChange} />
						`,
						{ props: { Stepper, onValueChange } },
					);

					const input = screen.getByRole('textbox');
					expect(input).toHaveValue((1.23456).toLocaleString());

					await user.click(screen.getByLabelText(label));

					expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([fromFractional[0]]);
					expect(input).toHaveValue(fromFractional[0].toLocaleString());
				});

				it('steps from numeric state after typed precision is formatted on blur', async () => {
					const onValueChange = vi.fn();

					const { user } = await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, onValueChange } = $props();</script>
								<TestNumberField {Stepper} defaultValue={undefined} {onValueChange} />
						`,
						{ props: { Stepper, onValueChange } },
					);

					const input = screen.getByRole('textbox');
					const button = screen.getByLabelText(label);

					await user.click(input);
					await user.keyboard('1.23456');
					fireEvent.blur(input);

					expect(input).toHaveValue((1.23456).toLocaleString());

					await user.click(button);
					expect(input).toHaveValue(fromFractional[0].toLocaleString());

					await user.click(button);
					expect(onValueChange.mock.lastCall?.[0]).toBe(fromFractional[1]);
					expect(input).toHaveValue(fromFractional[1].toLocaleString());
				});

				it('does not commit a stale value when a synced step is canceled after an external change', async () => {
					const onValueCommitted = vi.fn();
					let cancelNextChange = false;

					// Svelte: the template can't read the test's variables, so the veto runs in a callback.
					const handleValueChange = (
						_val: number | null,
						details: NumberFieldRootChangeEventDetails,
					) => {
						if (cancelNextChange) {
							details.cancel();
							return;
						}
					};
					const Controlled = svelte`
						<script lang="ts">
							let { Stepper, handleValueChange, onValueCommitted } = $props();
							let value = $state<number | null>(0);
						</script>
						<NumberField.Root
							{value}
							onValueChange={(next, details) => {
								handleValueChange(next, details);
								if (!details.isCanceled) value = next;
							}}
							{onValueCommitted}
						>
							<NumberField.Input />
							<Stepper />
							<button onclick={() => (value = 10)}>external</button>
						</NumberField.Root>
					`;

					await render(Controlled, { props: { Stepper, handleValueChange, onValueCommitted } });
					const button = screen.getByLabelText(label);

					// A prior committed step populates the internal `lastChangedValueRef`.
					fireEvent.click(button);
					expect(onValueCommitted.mock.calls.length).toBe(1);
					expect(onValueCommitted.mock.lastCall?.[0]).toBe(Number(steps[1]));

					// The controlled value changes externally to 10.
					fireEvent.click(screen.getByText('external'));

					// Canceling the next step must not commit the stale earlier value: the synced path
					// refreshes the commit ref to the current value before stepping.
					cancelNextChange = true;
					fireEvent.click(button);

					expect(onValueCommitted.mock.calls.length).toBe(1);
				});
			});

			describe('dirty input', () => {
				it('steps when input is dirty but not blurred (click)', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const input = screen.getByRole('textbox');
					await act(() => input.focus());

					fireEvent.input(input, { target: { value: '100' } });
					fireEvent.click(screen.getByRole('button'));

					expect(input).toHaveValue(fromDirty100);
				});

				it('steps when input is dirty but not blurred (pointerdown)', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const input = screen.getByRole('textbox');
					await act(() => input.focus());

					fireEvent.input(input, { target: { value: '100' } });
					fireEvent.pointerDown(screen.getByRole('button'));

					expect(input).toHaveValue(fromDirty100);
				});

				it('ignores non-primary pointer buttons', async () => {
					const onValueChange = vi.fn();

					// Controlled and pinned to 0, so the typed text stays out of sync with the stored value
					// and any dirty-text sync from the press would be reported.
					await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, onValueChange } = $props();</script>
								<TestNumberField {Stepper} defaultValue={undefined} value={0} {onValueChange} />
						`,
						{ props: { Stepper, onValueChange } },
					);

					const input = screen.getByRole('textbox');
					await act(() => input.focus());

					fireEvent.input(input, { target: { value: '100' } });
					onValueChange.mockClear();

					fireEvent.pointerDown(screen.getByRole('button'), { button: 1 });

					// A middle/right press must not even sync the dirty text, let alone start a hold.
					expect(onValueChange).not.toHaveBeenCalled();
					expect(input).toHaveValue('100');
				});

				it('does not step or commit when the dirty-input sync is canceled', async () => {
					const onValueChange = vi.fn((_value, details) => details.cancel());
					const onValueCommitted = vi.fn();

					await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, onValueChange, onValueCommitted } = $props();</script>
								<TestNumberField {Stepper} {onValueChange} {onValueCommitted} />
						`,
						{ props: { Stepper, onValueChange, onValueCommitted } },
					);

					const input = screen.getByRole('textbox');
					await act(() => input.focus());

					fireEvent.input(input, { target: { value: '100' } });
					// A keyboard/AT activation reaches `onClick` without a preceding `pointerdown`.
					fireEvent.click(screen.getByRole('button'));

					// Both the dirty-text sync and the step that follows it were vetoed: the step still runs
					// (from the unchanged stored 0, not the typed 100), the typed text is left alone, and
					// nothing is committed.
					expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(canceledDirtyStepValues);
					expect(input).toHaveValue('100');
					expect(onValueCommitted).not.toHaveBeenCalled();
				});

				it('does not emit a snapped intermediate when committing dirty text before a step', async () => {
					const onValueChange = vi.fn();
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, onValueChange } = $props();</script>
							<TestNumberField {Stepper} step={2} snapOnStep {onValueChange} />
					`,
						{ props: { Stepper, onValueChange } },
					);

					const input = screen.getByRole('textbox');
					await act(async () => input.focus());

					fireEvent.input(input, { target: { value: '7' } });
					onValueChange.mockClear();
					fireEvent.click(screen.getByRole('button'));

					// Typing already reported 7, so the press reports only the step. A directional snap of the
					// dirty "7" before stepping would emit an extra intermediate value (6).
					expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([snappedDirtyStep]);
					expect(input).toHaveValue(String(snappedDirtyStep));
				});
			});

			describe('touch', () => {
				it('treats pen pointer as touch-like', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					fireEvent.pointerDown(screen.getByRole('button'), { pointerType: 'pen', button: 0 });

					// A mouse press focuses the input; touch-like presses leave focus alone.
					expect(document.activeElement).toBe(document.body);
				});

				it.each([
					{ order: 'click before touchend', clickFirst: true },
					{ order: 'touchend before click', clickFirst: false },
				])('always steps on quick touch ($order, before TOUCH_TIMEOUT)', async ({ clickFirst }) => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const button = screen.getByRole('button');
					const input = screen.getByRole('textbox');

					function tap() {
						fireEvent.pointerDown(button, { pointerType: 'touch' });
						if (clickFirst) {
							fireEvent.click(button, { detail: 1 });
							fireEvent.touchEnd(button);
						} else {
							fireEvent.touchEnd(button);
							fireEvent.click(button, { detail: 1 });
						}
					}

					fireEvent.touchStart(button);
					fireEvent.mouseEnter(button);
					tap();

					expect(input).toHaveValue(steps[1]);

					fireEvent.touchStart(button);
					// No mouseenter occurs after the first focus
					tap();

					expect(input).toHaveValue(steps[2]);
				});

				it.skipIf(isJSDOM)('fires onValueCommitted once on first soft tap (touch)', async () => {
					const onValueCommitted = vi.fn();
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, onValueCommitted } = $props();</script>
							<TestNumberField {Stepper} {onValueCommitted} />
					`,
						{ props: { Stepper, onValueCommitted } },
					);

					const button = screen.getByLabelText(label);

					// Simulate the typical sequence with a 300ms tap delay producing mouse compatibility
					// events.
					fireEvent.touchStart(button);
					fireEvent.pointerDown(button, { pointerType: 'touch' });
					// No movement; quick tap
					fireEvent.touchEnd(button);
					// Compatibility mouse events and click
					fireEvent.mouseEnter(button);
					fireEvent.click(button, { detail: 1 });

					expect(onValueCommitted.mock.calls.length).toBe(1);
					expect(onValueCommitted.mock.calls[0][0]).toBe(Number(steps[1]));
				});
			});

			describe('press and hold', () => {
				clock.withFakeTimers();

				async function holdForThreeTicks() {
					await clock.tick(START_AUTO_CHANGE_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
				}

				it('steps continuously when holding pointerdown', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const button = screen.getByRole('button');
					const input = screen.getByRole('textbox');

					fireEvent.pointerDown(button);
					expect(input).toHaveValue(steps[1]);

					await holdForThreeTicks();
					expect(input).toHaveValue(steps[4]);

					fireEvent.pointerUp(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(input).toHaveValue(steps[4]);
				});

				it('does not step twice with pointerdown and click', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const button = screen.getByRole('button');

					fireEvent.pointerDown(button);
					fireEvent.pointerUp(button);
					fireEvent.click(button, { detail: 1 });

					expect(screen.getByRole('textbox')).toHaveValue(steps[1]);
				});

				it('stops calling onValueChange once the boundary is reached', async () => {
					const handleValueChange = vi.fn();
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, boundary, handleValueChange } = $props();</script>
							<TestNumberField {Stepper} {...boundary.props} onValueChange={handleValueChange} />
					`,
						{ props: { Stepper, boundary, handleValueChange } },
					);

					const button = screen.getByRole('button');
					const input = screen.getByRole('textbox');

					fireEvent.pointerDown(button);

					expect(input).toHaveValue(String(boundary.value));
					expect(handleValueChange.mock.calls.length).toBe(1);

					await clock.tick(START_AUTO_CHANGE_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(input).toHaveValue(String(boundary.value));
					expect(handleValueChange.mock.calls.length).toBe(1);

					fireEvent.pointerUp(button);
				});

				it('commits on release after a hold reaches the boundary', async () => {
					const onValueCommitted = vi.fn();
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, boundary, onValueCommitted } = $props();</script>
							<TestNumberField {Stepper} {...boundary.props} {onValueCommitted} />
					`,
						{ props: { Stepper, boundary, onValueCommitted } },
					);

					const button = screen.getByRole('button');

					fireEvent.pointerDown(button);
					await clock.tick(START_AUTO_CHANGE_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(screen.getByRole('textbox')).toHaveValue(String(boundary.value));
					expect(onValueCommitted).not.toHaveBeenCalled();

					fireEvent.pointerUp(button);

					expect(onValueCommitted.mock.calls.length).toBe(1);
					expect(onValueCommitted.mock.lastCall?.[0]).toBe(boundary.value);
				});

				it('does not commit a stale value when the first hold tick is canceled after dirty input', async () => {
					const onValueCommitted = vi.fn();
					let cancelNextChange = false;

					// Svelte: the template can't read the test's variables, so the veto runs in a callback.
					const handleValueChange = (
						_nextValue: number | null,
						details: NumberFieldRootChangeEventDetails,
					) => {
						if (cancelNextChange) {
							details.cancel();
							cancelNextChange = false;
							return;
						}
					};
					const Controlled = svelte`
						<script lang="ts">
							let { Stepper, handleValueChange, onValueCommitted } = $props();
							let value = $state<number | null>(0);
						</script>
						<NumberField.Root
							{value}
							onValueChange={(next, details) => {
								handleValueChange(next, details);
								if (!details.isCanceled) value = next;
							}}
							{onValueCommitted}
						>
							<NumberField.Input />
							<Stepper />
							<button onclick={() => (value = 10)}>external</button>
						</NumberField.Root>
					`;

					await render(Controlled, { props: { Stepper, handleValueChange, onValueCommitted } });
					const button = screen.getByLabelText(label);
					const input = screen.getByRole('textbox');

					fireEvent.click(button);
					expect(onValueCommitted.mock.lastCall?.[0]).toBe(Number(steps[1]));

					fireEvent.click(screen.getByText('external'));
					expect(input).toHaveValue('10');

					fireEvent.focus(input);
					fireEvent.input(input, { target: { value: '-' } });
					expect(input).toHaveValue('-');

					cancelNextChange = true;
					fireEvent.pointerDown(button);
					fireEvent.pointerUp(button);

					expect(onValueCommitted.mock.calls.length).toBe(2);
					expect(onValueCommitted.mock.lastCall?.[0]).toBe(10);
				});

				it('stops stepping after mouseleave', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const button = screen.getByRole('button');
					const input = screen.getByRole('textbox');

					fireEvent.pointerDown(button);
					expect(input).toHaveValue(steps[1]);

					await holdForThreeTicks();
					expect(input).toHaveValue(steps[4]);

					fireEvent.mouseLeave(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(input).toHaveValue(steps[4]);
				});

				it('starts stepping again after mouseleave then mouseenter', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const button = screen.getByRole('button');
					const input = screen.getByRole('textbox');

					fireEvent.pointerDown(button);
					expect(input).toHaveValue(steps[1]);

					await holdForThreeTicks();
					expect(input).toHaveValue(steps[4]);

					fireEvent.mouseLeave(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					expect(input).toHaveValue(steps[4]);

					fireEvent.mouseEnter(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(input).toHaveValue(steps[5]);
				});

				it('does not start stepping again after mouseleave then mouseenter after pointerup', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} />
					`,
						{ props: { Stepper } },
					);

					const button = screen.getByRole('button');
					const input = screen.getByRole('textbox');

					fireEvent.pointerDown(button);
					expect(input).toHaveValue(steps[1]);

					await holdForThreeTicks();
					expect(input).toHaveValue(steps[4]);

					fireEvent.pointerUp(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					expect(input).toHaveValue(steps[4]);

					fireEvent.mouseLeave(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					expect(input).toHaveValue(steps[4]);

					fireEvent.mouseEnter(button);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(input).toHaveValue(steps[4]);
				});

				it('cancels an active mouse press-and-hold interaction when disabled', async () => {
					const { setProps } = await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, disabled } = $props();</script>
							<TestNumberField {Stepper} {disabled} />
					`,
						{ props: { Stepper, disabled: false } },
					);

					const input = screen.getByRole('textbox');
					const button = screen.getByRole('button', { name: label });

					fireEvent.pointerDown(button, { button: 0, pointerType: 'mouse' });
					expect(input).toHaveValue(steps[1]);

					await setProps({ disabled: true });

					await clock.tick(START_AUTO_CHANGE_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);
					await clock.tick(CHANGE_VALUE_TICK_DELAY);

					expect(input).toHaveValue(steps[1]);

					await setProps({ disabled: false });
					fireEvent.mouseLeave(button);
					fireEvent.mouseEnter(button);

					expect(input).toHaveValue(steps[1]);
				});

				it('cancels the compatibility click from a touch press when disabled', async () => {
					const { setProps } = await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, disabled } = $props();</script>
							<TestNumberField {Stepper} {disabled} />
					`,
						{ props: { Stepper, disabled: false } },
					);

					const input = screen.getByRole('textbox');
					const button = screen.getByRole('button', { name: label });

					fireEvent.touchStart(button);
					fireEvent.pointerDown(button, { pointerType: 'touch' });

					await setProps({ disabled: true });
					await setProps({ disabled: false });

					fireEvent.pointerUp(button, { pointerType: 'touch' });
					fireEvent.touchEnd(button);
					fireEvent.mouseEnter(button);
					fireEvent.click(button, { detail: 1 });

					expect(input).toHaveValue('0');
				});

				it('removes the global release listener when unmounted during a hold', async () => {
					const addEventListener = vi.spyOn(window, 'addEventListener');
					const removeEventListener = vi.spyOn(window, 'removeEventListener');

					const App = svelte`
						<script lang="ts">
							import TestNumberField from './fixtures/TestNumberField.svelte';
							let { Stepper, mounted } = $props();
						</script>
						{#if mounted}
							<TestNumberField {Stepper} />
						{/if}
					`;

					try {
						const { setProps } = await render(App, { props: { Stepper, mounted: true } });
						fireEvent.pointerDown(screen.getByRole('button'));

						const pointerUpListener = addEventListener.mock.calls.find(
							([type]) => type === 'pointerup',
						);
						expect(pointerUpListener).toBeDefined();

						await setProps({ mounted: false });

						expect(removeEventListener).toHaveBeenCalledWith('pointerup', pointerUpListener?.[1], {
							once: true,
						});
					} finally {
						addEventListener.mockRestore();
						removeEventListener.mockRestore();
					}
				});
			});

			describe('disabled and read-only states', () => {
				it('does not step when readOnly', async () => {
					await render(
						svelte`
							<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper } = $props();</script>
							<TestNumberField {Stepper} defaultValue={undefined} readOnly />
					`,
						{ props: { Stepper } },
					);

					fireEvent.click(screen.getByRole('button'));
					expect(screen.getByRole('textbox')).toHaveValue('');
				});

				it('does not step when root is disabled', async () => {
					const handleValueChange = vi.fn();
					await render(
						svelte`
								<script lang="ts">import TestNumberField from './fixtures/TestNumberField.svelte'; let { Stepper, handleValueChange } = $props();</script>
								<TestNumberField {Stepper} defaultValue={undefined} disabled onValueChange={handleValueChange} />
						`,
						{ props: { Stepper, handleValueChange } },
					);

					fireEvent.click(screen.getByRole('button'));
					expect(screen.getByRole('textbox')).toHaveValue('');
					expect(handleValueChange.mock.calls.length).toBe(0);
				});

				it('does not step when the button is disabled', async () => {
					const handleValueChange = vi.fn();
					await render(
						svelte`
								<script lang="ts">let { Stepper, handleValueChange } = $props();</script>
								<NumberField.Root defaultValue={0} onValueChange={handleValueChange}>
									<Stepper disabled />
									<NumberField.Input />
								</NumberField.Root>
						`,
						{ props: { Stepper, handleValueChange } },
					);
					const input = screen.getByRole('textbox');
					const button = screen.getByRole('button');
					expect(button).toHaveAttribute('disabled');
					expect(input).toHaveValue('0');

					fireEvent.pointerDown(button);
					expect(handleValueChange.mock.calls.length).toBe(0);
					expect(input).toHaveValue('0');
				});

				it.each([
					{ scenario: 'root is disabled', rootDisabled: true, buttonDisabled: false },
					{ scenario: 'button is disabled', rootDisabled: false, buttonDisabled: true },
				])(
					'passes disabled state to className when $scenario',
					async ({ rootDisabled, buttonDisabled }) => {
						const classNameSpy = vi.fn();
						await render(
							svelte`
									<script lang="ts">let { Stepper, rootDisabled, buttonDisabled, classNameSpy } = $props();</script>
									<NumberField.Root disabled={rootDisabled}>
										<Stepper disabled={buttonDisabled} class={classNameSpy} />
										<NumberField.Input />
									</NumberField.Root>
							`,
							{ props: { Stepper, rootDisabled, buttonDisabled, classNameSpy } },
						);

						expect(classNameSpy.mock.lastCall?.[0]).toHaveProperty('disabled', true);
					},
				);
			});
		},
	);
});
