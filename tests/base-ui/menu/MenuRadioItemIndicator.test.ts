// Ported from mui/base-ui packages/react/src/menu/radio-item-indicator/MenuRadioItemIndicator.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

const ANIMATION_CSS =
	'<style>@keyframes test-anim { to { opacity: 0; } } .animation-test-indicator[data-ending-style] { animation: test-anim 1ms; }</style>';

describe('<Menu.RadioItemIndicator />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.RadioItemIndicator, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.RadioGroup>
								<Menu.RadioItem value=""><Part keepMounted {...partProps} bind:ref /></Menu.RadioItem>
							</Menu.RadioGroup>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
	}));

	it('throws when rendered outside Menu.RadioItem', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Menu.RadioItemIndicator />`)).rejects.toThrow(
				'Base UI: MenuRadioItemContext is missing. MenuRadioItem parts must be placed within <Menu.RadioItem>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it.skipIf(isJSDOM)(
		'should remove the indicator when there is no exit animation defined',
		async ({ onTestFinished }) => {
			const frameCallbacks: FrameRequestCallback[] = [];
			const requestAnimationFrameSpy = vi
				.spyOn(window, 'requestAnimationFrame')
				.mockImplementation((callback) => {
					frameCallbacks.push(callback);
					return frameCallbacks.length;
				});
			onTestFinished(() => requestAnimationFrameSpy.mockRestore());

			await render(svelte`
				<script lang="ts">let value = $state('a');</script>
				<div>
					<button onclick={() => (value = 'b')}>Close</button>
					<Menu.Root open modal={false}>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.RadioGroup {value}>
										<Menu.RadioItem value="a">
											<Menu.RadioItemIndicator data-testid="indicator" />
										</Menu.RadioItem>
										<Menu.RadioItem value="b">
											<Menu.RadioItemIndicator keepMounted />
										</Menu.RadioItem>
									</Menu.RadioGroup>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</div>
			`);

			expect(screen.queryByTestId('indicator')).not.toBe(null);

			await waitFor(() => expect(frameCallbacks.length).toBeGreaterThan(0));
			while (frameCallbacks.length > 0) {
				await act(() => {
					const callbacks = frameCallbacks.splice(0);
					callbacks.forEach((callback) => callback(performance.now()));
				});
			}
			requestAnimationFrameSpy.mockRestore();

			fireEvent.click(screen.getByText('Close'));

			await waitFor(() => {
				expect(screen.queryByTestId('indicator')).toBe(null);
			});
		},
	);

	// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. A function
	// binding whose setter does nothing keeps the parent's value, as Base UI keeps a controlled prop.
	it.skipIf(isJSDOM)('should remove the indicator when the animation finishes', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		let animationFinished = false;
		const notifyAnimationFinished = () => {
			animationFinished = true;
		};

		const { user } = await render(
			svelte`
				<script lang="ts">
					let { css, notifyAnimationFinished } = $props();
					let value = $state('a');
				</script>
				<div>
					{@html css}
					<button onclick={() => (value = 'b')}>Close</button>
					<Menu.Root bind:open={() => true, () => {}} modal={false}>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.RadioGroup {value}>
										<Menu.RadioItem value="a">
											<Menu.RadioItemIndicator
												class="animation-test-indicator"
												data-testid="indicator"
												keepMounted
												onanimationend={notifyAnimationFinished}
											/>
										</Menu.RadioItem>
										<Menu.RadioItem value="b">
											<Menu.RadioItemIndicator keepMounted />
										</Menu.RadioItem>
									</Menu.RadioGroup>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</div>
			`,
			{ props: { css: ANIMATION_CSS, notifyAnimationFinished } },
		);

		expect(screen.getByTestId('indicator')).not.toBe(null);

		const closeButton = screen.getByText('Close');
		await user.click(closeButton);

		await waitFor(() => {
			expect(animationFinished).toBe(true);
		});
	});

	it.skipIf(isJSDOM)(
		'keeps the indicator mounted to play its exit animation when unchecked without keepMounted',
		async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			await render(
				svelte`
					<script lang="ts">
						let { css } = $props();
						let value = $state('a');
					</script>
					<div>
						{@html css}
						<button onclick={() => (value = 'b')}>Select b</button>
						<Menu.Root open modal={false}>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.RadioGroup {value}>
											<Menu.RadioItem value="a">
												<Menu.RadioItemIndicator
													class="animation-test-indicator"
													data-testid="indicator"
												/>
											</Menu.RadioItem>
											<Menu.RadioItem value="b">
												<Menu.RadioItemIndicator />
											</Menu.RadioItem>
										</Menu.RadioGroup>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</div>
				`,
				{ props: { css: ANIMATION_CSS } },
			);

			expect(screen.getByTestId('indicator')).not.toBe(null);

			fireEvent.click(screen.getByText('Select b'));

			expect(screen.getByTestId('indicator')).toHaveAttribute('data-ending-style');

			await waitFor(() => {
				expect(screen.queryByTestId('indicator')).toBe(null);
			});
		},
	);
});
