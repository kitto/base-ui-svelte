// Ported from mui/base-ui packages/react/src/checkbox/indicator/CheckboxIndicator.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it, afterEach } from 'vitest';
import { Checkbox } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Checkbox.Indicator />', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	// Base UI provides a hand-made context with `checked: true`; a checked Root provides the same.
	describeConformance(Checkbox.Indicator, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Checkbox.Root checked><Part {...partProps} bind:ref /></Checkbox.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Checkbox.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Checkbox.Indicator />`)).rejects.toThrow(
				'Base UI: CheckboxRootContext is missing. Checkbox parts must be placed within <Checkbox.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('should not render indicator by default', async () => {
		await render(svelte`
			<Checkbox.Root>
				<Checkbox.Indicator data-testid="indicator" />
			</Checkbox.Root>
		`);
		const indicator = screen.queryByTestId('indicator');
		expect(indicator).toBe(null);
	});

	it('should render indicator when checked', async () => {
		await render(svelte`
			<Checkbox.Root checked>
				<Checkbox.Indicator data-testid="indicator" />
			</Checkbox.Root>
		`);
		const indicator = screen.getByTestId('indicator');
		expect(indicator).not.toBe(null);
	});

	describe('prop: keepMounted', () => {
		it('should keep indicator mounted when unchecked', async () => {
			await render(svelte`
				<Checkbox.Root>
					<Checkbox.Indicator data-testid="indicator" keepMounted />
				</Checkbox.Root>
			`);
			const indicator = screen.getByTestId('indicator');
			expect(indicator).not.toBe(null);
		});

		it('should keep indicator mounted when checked', async () => {
			await render(svelte`
				<Checkbox.Root checked>
					<Checkbox.Indicator data-testid="indicator" keepMounted />
				</Checkbox.Root>
			`);
			const indicator = screen.getByTestId('indicator');
			expect(indicator).not.toBe(null);
		});

		it('should keep indicator mounted when indeterminate', async () => {
			await render(svelte`
				<Checkbox.Root indeterminate>
					<Checkbox.Indicator data-testid="indicator" keepMounted />
				</Checkbox.Root>
			`);
			const indicator = screen.getByTestId('indicator');
			expect(indicator).not.toBe(null);
		});
	});

	it.skipIf(isJSDOM)(
		'should remove the indicator when there is no exit animation defined',
		async () => {
			const { user } = await render(svelte`
			<script lang="ts">
				let checked = $state(true);
			</script>
			<div>
				<button onclick={() => (checked = false)}>Close</button>
				<Checkbox.Root {checked}>
					<Checkbox.Indicator data-testid="indicator" />
				</Checkbox.Root>
			</div>
		`);

			expect(screen.getByTestId('indicator')).not.toBe(null);

			const closeButton = screen.getByText('Close');

			await user.click(closeButton);

			await waitFor(() => {
				expect(screen.queryByTestId('indicator')).toBe(null);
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
					let checked = $state(true);
				</script>
				<div>
					{@html '<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-indicator[data-ending-style] { animation: test-anim 1ms; }</style>'}
					<button onclick={() => (checked = false)}>Close</button>
					<Checkbox.Root {checked}>
						<Checkbox.Indicator
							class="animation-test-indicator"
							data-testid="indicator"
							onanimationend={notifyAnimationFinished}
							keepMounted
						/>
					</Checkbox.Root>
				</div>
			`,
			{ props: { notifyAnimationFinished } },
		);
		expect(screen.getByTestId('indicator')).not.toBe(null);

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
			const getAnimations = vi.fn((): Animation[] => []);

			function notifyTransitionFinished() {
				transitionFinished = true;
			}

			function handleIndicatorRef(element: HTMLElement) {
				element.getAnimations = getAnimations;
			}

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { notifyTransitionFinished, handleIndicatorRef } = $props();
						let checked = $state(false);

						function handleCheck() {
							checked = true;
						}
					</script>
					<div>
						{@html '<style>.animation-test-indicator { transition: opacity 1ms; } .animation-test-indicator[data-starting-style], .animation-test-indicator[data-ending-style] { opacity: 0; }</style>'}
						<button onclick={handleCheck}>Check</button>
						<Checkbox.Root {checked}>
							<Checkbox.Indicator
								class="animation-test-indicator"
								data-testid="indicator"
								ontransitionend={notifyTransitionFinished}
								{@attach handleIndicatorRef}
							/>
						</Checkbox.Root>
					</div>
				`,
				{ props: { notifyTransitionFinished, handleIndicatorRef } },
			);
			expect(screen.queryByTestId('indicator')).toBe(null);

			await user.click(screen.getByText('Check'));

			await waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(screen.getByTestId('indicator')).not.toBe(null);
			expect(getAnimations).not.toHaveBeenCalled();
		});

		it('applies data-ending-style before unmount', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			await render(svelte`
				<script lang="ts">
					let checked = $state(true);

					function handleUncheck() {
						checked = false;
					}
				</script>
				<div>
					{@html '<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-indicator[data-ending-style] { animation: test-anim 1ms; }</style>'}
					<button onclick={handleUncheck}>Uncheck</button>
					<Checkbox.Root {checked}>
						<Checkbox.Indicator class="animation-test-indicator" data-testid="indicator" />
					</Checkbox.Root>
				</div>
			`);
			expect(screen.getByTestId('indicator')).not.toBe(null);

			// `user.click` can yield a frame, which is long enough for the 1ms animation to finish.
			fireEvent.click(screen.getByText('Uncheck'));

			expect(screen.getByTestId('indicator')).toHaveAttribute('data-ending-style');

			await waitFor(() => {
				expect(screen.queryByTestId('indicator')).toBe(null);
			});
		});

		// Svelte has no `React.Profiler`; a MutationObserver on the container records the indicator
		// count after each batch of DOM changes instead of after each React commit.
		it('removes all indicators in a single commit when multiple checkboxes are unchecked', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const indicatorCounts: number[] = [];

			const { user, container } = await render(svelte`
				<script lang="ts">
					let checked = $state(true);

					function handleUncheck() {
						checked = false;
					}
				</script>
				<div>
					{@html '<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-indicator[data-ending-style] { animation: test-anim 1ms; }</style>'}
					<button onclick={handleUncheck}>Uncheck</button>
					{#each Array.from({ length: 10 }, (_, index) => index) as index (index)}
						<Checkbox.Root {checked}>
							<Checkbox.Indicator
								class="animation-test-indicator"
								data-testid={'indicator-' + index}
							/>
						</Checkbox.Root>
					{/each}
				</div>
			`);

			const observer = new MutationObserver(() => {
				indicatorCounts.push(document.querySelectorAll('[data-testid^="indicator-"]').length);
			});
			observer.observe(container, { childList: true, subtree: true });

			try {
				await user.click(screen.getByText('Uncheck'));

				await waitFor(() => {
					expect(screen.queryByTestId('indicator-0')).toBe(null);
				});
				expect(screen.queryByTestId('indicator-9')).toBe(null);

				expect(indicatorCounts).toContain(0);
				expect(indicatorCounts.every((count) => count === 0 || count === 10)).toBe(true);
			} finally {
				observer.disconnect();
			}
		});
	});
});
