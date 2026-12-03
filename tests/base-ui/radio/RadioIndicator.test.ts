// Ported from mui/base-ui packages/react/src/radio/indicator/RadioIndicator.test.tsx @ v1.9.0
import { expect, describe, beforeEach, it, afterEach } from 'vitest';
import { Radio } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Radio.Indicator />', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	describeConformance(Radio.Indicator, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Radio.Root value=""><Part {...partProps} bind:ref /></Radio.Root>
		`,
	}));

	it.skipIf(isJSDOM)(
		'should remove the indicator when there is no exit animation defined',
		async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let value = $state('a');
				</script>
				<div>
					<button onclick={() => (value = 'b')}>Close</button>
					<RadioGroup {value}>
						<Radio.Root value="a">
							<Radio.Indicator class="animation-test-indicator" data-testid="indicator-a" />
						</Radio.Root>
						<Radio.Root value="a">
							<Radio.Indicator class="animation-test-indicator" />
						</Radio.Root>
					</RadioGroup>
				</div>
			`);

			expect(screen.getByTestId('indicator-a')).not.toBe(null);

			const closeButton = screen.getByText('Close');

			await user.click(closeButton);

			await waitFor(() => {
				expect(screen.queryByTestId('indicator-a')).toBe(null);
			});
		},
	);

	it.skipIf(isJSDOM)('should remove the indicator when the animation finishes', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		let animationFinished = false;
		const notifyAnimationFinished = () => {
			animationFinished = true;
		};

		const { user } = await render(
			svelte`
				<script lang="ts">
					let { notifyAnimationFinished } = $props();
					let value = $state('a');
				</script>
				<div>
					{@html '<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-indicator[data-ending-style] { animation: test-anim 1ms; }</style>'}
					<button onclick={() => (value = 'b')}>Close</button>
					<RadioGroup {value}>
						<Radio.Root value="a">
							<Radio.Indicator
								class="animation-test-indicator"
								keepMounted
								onanimationend={notifyAnimationFinished}
								data-testid="indicator-a"
							/>
						</Radio.Root>
						<Radio.Root value="a">
							<Radio.Indicator class="animation-test-indicator" keepMounted />
						</Radio.Root>
					</RadioGroup>
				</div>
			`,
			{ props: { notifyAnimationFinished } },
		);

		expect(screen.getByTestId('indicator-a')).not.toBe(null);

		const closeButton = screen.getByText('Close');
		await user.click(closeButton);

		await waitFor(() => {
			expect(animationFinished).toBe(true);
		});
	});

	describe.skipIf(isJSDOM)('animations', () => {
		afterEach(() => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
		});

		it('triggers enter animation via data-starting-style when mounting', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			let transitionFinished = false;
			function notifyTransitionFinished() {
				transitionFinished = true;
			}

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { notifyTransitionFinished } = $props();
						let value = $state('b');

						function handleSelectA() {
							value = 'a';
						}
					</script>
					<div>
						{@html '<style>.animation-test-indicator { transition: opacity 1ms; } .animation-test-indicator[data-starting-style], .animation-test-indicator[data-ending-style] { opacity: 0; }</style>'}
						<button onclick={handleSelectA}>Select a</button>
						<RadioGroup {value}>
							<Radio.Root value="a">
								<Radio.Indicator
									class="animation-test-indicator"
									data-testid="indicator-a"
									ontransitionend={notifyTransitionFinished}
								/>
							</Radio.Root>
							<Radio.Root value="b">
								<Radio.Indicator class="animation-test-indicator" data-testid="indicator-b" />
							</Radio.Root>
						</RadioGroup>
					</div>
				`,
				{ props: { notifyTransitionFinished } },
			);
			expect(screen.queryByTestId('indicator-a')).toBe(null);

			await user.click(screen.getByText('Select a'));

			await waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(screen.getByTestId('indicator-a')).not.toBe(null);
		});

		it('applies data-ending-style before unmount', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			await render(svelte`
				<script lang="ts">
					let value = $state('a');

					function handleSelectB() {
						value = 'b';
					}
				</script>
				<div>
					{@html '<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-indicator[data-ending-style] { animation: test-anim 1ms; }</style>'}
					<button onclick={handleSelectB}>Select b</button>
					<RadioGroup {value}>
						<Radio.Root value="a">
							<Radio.Indicator class="animation-test-indicator" data-testid="indicator-a" />
						</Radio.Root>
						<Radio.Root value="b">
							<Radio.Indicator class="animation-test-indicator" data-testid="indicator-b" />
						</Radio.Root>
					</RadioGroup>
				</div>
			`);
			expect(screen.getByTestId('indicator-a')).not.toBe(null);

			fireEvent.click(screen.getByText('Select b'));

			expect(screen.getByTestId('indicator-a')).toHaveAttribute('data-ending-style');

			await waitFor(() => {
				expect(screen.queryByTestId('indicator-a')).toBe(null);
			});
		});
	});
});
