// Ported from mui/base-ui packages/react/src/collapsible/panel/CollapsiblePanel.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Collapsible } from '../../../src/index.js';
import type { CollapsibleRootChangeEventDetails } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';

const PANEL_CONTENT = 'This is panel content';

function fireBeforeMatch(element: Element) {
	fireEvent(
		element,
		new window.Event('beforematch', {
			bubbles: true,
			cancelable: false,
		}),
	);
}

function waitForAnimationFrame() {
	return new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});
}

// Svelte: Base UI's tests render a `<style>` element beside the collapsible in JSX. svelte``
// templates cannot interpolate, so the stylesheet text and the Root and Panel props are passed in.
const Styled = svelte`
	<script lang="ts">let { css, rootProps = {}, panelProps = {}, panelContent } = $props();</script>
	{#if css}{@html '<style>' + css + '</style>'}{/if}
	<Collapsible.Root {...rootProps}>
		<Collapsible.Trigger>Trigger</Collapsible.Trigger>
		<Collapsible.Panel {...panelProps}>{panelContent}</Collapsible.Panel>
	</Collapsible.Root>
`;

const HEIGHT_TRANSITION_CSS = `
	.transition-test-panel {
		overflow: hidden;
		height: var(--collapsible-panel-height);
		transition: height 100ms linear;
	}

	.transition-test-panel[data-starting-style],
	.transition-test-panel[data-ending-style] {
		height: 0;
	}
`;

const SLOW_HEIGHT_TRANSITION_CSS = `
	.transition-test-panel {
		overflow: hidden;
		height: var(--collapsible-panel-height);
		transition-property: height;
		transition-duration: 999ms;
		transition-timing-function: linear;
	}

	.transition-test-panel[data-starting-style],
	.transition-test-panel[data-ending-style] {
		height: 0;
	}
`;

const SLIDE_DOWN_KEYFRAMES = `
	@keyframes panel-slide-down {
		from {
			height: 0;
		}

		to {
			height: var(--collapsible-panel-height);
		}
	}
`;

const SLIDE_UP_KEYFRAMES = `
	@keyframes panel-slide-up {
		from {
			height: var(--collapsible-panel-height);
		}

		to {
			height: 0;
		}
	}
`;

describe('<Collapsible.Panel />', () => {
	const { render } = createRenderer();

	// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`.
	function renderToString(_component: unknown, _options?: unknown): Promise<void> {
		throw new Error('renderToString is not implemented in tests/utils yet.');
	}

	describeConformance(Collapsible.Panel, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Collapsible.Root defaultOpen><Part {...partProps} bind:ref /></Collapsible.Root>
		`,
	}));

	it('warns when hiddenUntilFound overrides keepMounted={false}', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(
				svelte`
					<script lang="ts">let { panelContent } = $props();</script>
					<Collapsible.Root>
						<Collapsible.Panel hiddenUntilFound keepMounted={false}>
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT } },
			);

			expect(warnSpy).toHaveBeenCalledWith(
				'Base UI: The `keepMounted={false}` prop on `Collapsible.Panel` is ignored when `hiddenUntilFound` is enabled, since the panel must remain mounted while closed.',
			);
			expect(screen.getByText(PANEL_CONTENT).getAttribute('hidden')).toBe('until-found');
		} finally {
			warnSpy.mockRestore();
		}
	});

	describe('prop: keepMounted', () => {
		it('does not unmount the panel when true', async () => {
			await render(
				svelte`
					<script lang="ts">
						let { panelContent } = $props();
						let open = $state(false);
					</script>
					<Collapsible.Root {open} onOpenChange={(next) => (open = next)}>
						<Collapsible.Trigger />
						<Collapsible.Panel keepMounted>{panelContent}</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT } },
			);

			const trigger = screen.getByRole('button');

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
			expect(screen.queryByText(PANEL_CONTENT)).not.toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-closed');

			fireEvent.click(trigger);
			await flushMicrotasks();

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger.getAttribute('aria-controls')).toBe(
				screen.queryByText(PANEL_CONTENT)?.getAttribute('id'),
			);
			expect(screen.queryByText(PANEL_CONTENT)).toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('data-panel-open');

			fireEvent.click(trigger);
			await flushMicrotasks();

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(trigger.getAttribute('aria-controls')).toBe(null);
			expect(screen.queryByText(PANEL_CONTENT)).not.toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-closed');
		});

		it.skipIf(isJSDOM)(
			'hides the panel after external controlled close when true and no animations are applied',
			async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							let { panelContent } = $props();
							let open = $state(false);
						</script>
						<Collapsible.Root {open} onOpenChange={(next) => (open = next)}>
							<Collapsible.Trigger>Trigger</Collapsible.Trigger>
							<Collapsible.Panel keepMounted>{panelContent}</Collapsible.Panel>
						</Collapsible.Root>

						<button type="button" onclick={() => (open = !open)}>toggle externally</button>
					`,
					{ props: { panelContent: PANEL_CONTENT } },
				);

				const trigger = screen.getByRole('button', { name: 'Trigger' });
				const externalTrigger = screen.getByRole('button', { name: 'toggle externally' });
				const panel = screen.getByText(PANEL_CONTENT);

				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(panel).toHaveAttribute('hidden');
				expect(panel).toHaveAttribute('data-closed');
				expect(panel).not.toHaveAttribute('data-ending-style');

				await user.click(externalTrigger);

				expect(trigger).toHaveAttribute('aria-expanded', 'true');
				expect(panel).not.toHaveAttribute('hidden');
				expect(panel).toHaveAttribute('data-open');

				await user.click(externalTrigger);

				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(panel).toHaveAttribute('hidden');
				expect(panel).toHaveAttribute('data-closed');
				expect(panel).not.toHaveAttribute('data-ending-style');
			},
		);
	});

	it('unmounts a panel that mounts after the close has already entered the ending phase', async () => {
		const renderedStatuses: Array<Collapsible.Panel.State['transitionStatus']> = [];
		const recordStatus = (status: Collapsible.Panel.State['transitionStatus']) => {
			renderedStatuses.push(status);
			return '';
		};

		await render(
			svelte`
				<script lang="ts">let { panelContent, recordStatus } = $props();</script>
				<Collapsible.Root defaultOpen>
					<Collapsible.Trigger>Trigger</Collapsible.Trigger>
					<Collapsible.Panel>
						{#snippet render({ children, ...props }, state)}
							{recordStatus(state.transitionStatus)}
							{#if state.open || state.transitionStatus === 'ending'}
								<div {...props}>{@render children?.()}</div>
							{/if}
						{/snippet}
						{panelContent}
					</Collapsible.Panel>
				</Collapsible.Root>
			`,
			{ props: { panelContent: PANEL_CONTENT, recordStatus } },
		);

		fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));

		await act(async () => {
			await waitForAnimationFrame();
		});

		expect(renderedStatuses).toContain('ending');
		expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
	});

	describe.skipIf(isJSDOM)('CSS transitions', () => {
		it('applies data-starting-style while opening', async () => {
			await render(Styled, {
				props: {
					css: HEIGHT_TRANSITION_CSS,
					panelProps: { class: 'transition-test-panel', 'data-testid': 'panel' },
					panelContent: PANEL_CONTENT,
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });

			// Keep this synchronous so the transient starting-style render is observable.
			fireEvent.click(trigger);

			const panel = screen.getByTestId('panel');

			expect(panel).toHaveAttribute('data-starting-style');
			expect(panel).toHaveAttribute('data-open');
		});

		it('restores a measured height before applying closing transition styles', async () => {
			const { user } = await render(Styled, {
				props: {
					css: `
						.transition-test-panel {
							overflow: hidden;
							height: var(--collapsible-panel-height);
							transition: height 100ms linear;
						}

						.transition-test-panel[data-ending-style] {
							height: 0;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'transition-test-panel', 'data-testid': 'panel' },
					panelContent: PANEL_CONTENT,
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const panel = screen.getByTestId('panel');

			await waitFor(() => {
				expect(panel.style.getPropertyValue('--collapsible-panel-height')).toBe('auto');
			});

			await user.click(trigger);

			// Both hold only mid-transition, so check them in one snapshot.
			await waitFor(() => {
				expect({
					endingStyle: panel.hasAttribute('data-ending-style'),
					height: panel.style.getPropertyValue('--collapsible-panel-height'),
				}).toEqual({ endingStyle: true, height: expect.stringMatching(/px$/) });
			});
		});

		it('unmounts a zero-size panel without waiting for unrelated transitions', async () => {
			await render(Styled, {
				props: {
					css: `
						.zero-size-panel {
							overflow: hidden;
							width: 0;
							height: 0;
							opacity: 1;
							transition: opacity 10s linear;
						}

						.zero-size-panel[data-ending-style] {
							opacity: 0;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'zero-size-panel', 'data-testid': 'panel' },
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });

			expect(screen.getByTestId('panel')).toHaveAttribute('data-open');

			fireEvent.click(trigger);
			await act(async () => {
				await waitForAnimationFrame();
			});

			expect(screen.queryByTestId('panel')).toBe(null);
		});

		it('finishes closing when the render function removes the panel element', async () => {
			const onOpenChange = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">let { panelContent, onOpenChange } = $props();</script>
					<Collapsible.Root defaultOpen {onOpenChange}>
						<Collapsible.Trigger>Trigger</Collapsible.Trigger>
						<Collapsible.Panel style={{ transition: 'height 100ms linear' }}>
							{#snippet render({ children, ...props }, state)}
								{#if state.open}<div {...props}>{@render children?.()}</div>{/if}
							{/snippet}
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT, onOpenChange } },
			);

			const trigger = screen.getByRole('button', { name: 'Trigger' });

			expect(screen.getByText(PANEL_CONTENT)).toHaveAttribute('data-open');

			await user.click(trigger);
			await act(async () => {
				await waitForAnimationFrame();
			});

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
			expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
			// Closing settles even though no element is left to animate.
			expect(trigger).not.toHaveAttribute('data-ending-style');
		});

		it('preserves inline alignment styles while measuring an opening panel', async () => {
			const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			try {
				await render(Styled, {
					props: {
						css: `
							@keyframes panel-fade-in {
								from {
									opacity: 0;
								}

								to {
									opacity: 1;
								}
							}

							.mixed-motion-panel {
								height: var(--collapsible-panel-height);
								transition: height 100ms linear;
								animation: panel-fade-in 100ms linear;
							}

							.mixed-motion-panel[data-starting-style] {
								height: 0;
							}
						`,
						panelProps: {
							class: 'mixed-motion-panel',
							'data-testid': 'panel',
							keepMounted: true,
							style: { justifyContent: 'center' },
						},
						panelContent: PANEL_CONTENT,
					},
				});

				const trigger = screen.getByRole('button', { name: 'Trigger' });
				const panel = screen.getByTestId('panel');

				fireEvent.click(trigger);

				expect(panel).toHaveAttribute('data-starting-style');
				expect(panel.style.getPropertyValue('justify-content')).toBe('initial');
				expect(panel.style.getPropertyPriority('justify-content')).toBe('important');
				expect(warnSpy).toHaveBeenCalledWith(
					'Base UI: CSS transitions and CSS animations both detected on Collapsible or Accordion panel. Only one of either animation type should be used.',
				);

				await act(async () => {
					await waitForAnimationFrame();
				});

				expect(panel.style.justifyContent).toBe('center');
			} finally {
				warnSpy.mockRestore();
			}
		});

		it('keeps exit transitions working after a close is interrupted by reopening', async () => {
			// Keep the close running long enough for a slow run to interrupt it. Without animations,
			// `data-ending-style` only lasts a frame and `waitFor` can miss it.
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			const { user } = await render(Styled, {
				props: {
					css: `
						.interruptible-panel {
							overflow: hidden;
							height: var(--collapsible-panel-height);
							transition: height 10s linear;
						}

						.interruptible-panel[data-starting-style],
						.interruptible-panel[data-ending-style] {
							height: 0;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'interruptible-panel', 'data-testid': 'panel' },
					panelContent: PANEL_CONTENT,
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const panel = screen.getByTestId('panel');

			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-ending-style');
			});

			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-open');
			});
			await waitFor(() => {
				expect(panel).not.toHaveAttribute('data-starting-style');
			});

			fireEvent.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-ending-style');
			});
			expect(screen.getByTestId('panel')).toBe(panel);
		});

		it('keeps the measured size when an open animation finishes during a close commit', async () => {
			const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			const abortSpy = vi.spyOn(AbortController.prototype, 'abort').mockImplementation(() => {});
			let animationStarted = false;
			const animation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
			animation.play();

			const onOpenLayout = (open: boolean) => {
				if (!open && animationStarted) {
					animation.finish();
				}
			};

			const setPanelRef = (node: HTMLDivElement) => {
				node.getAnimations = () => {
					if (node.hasAttribute('data-open')) {
						animationStarted = true;
						return [animation];
					}

					return [];
				};
			};

			// Svelte: the upstream `ResolveAnimationOnClose` component, a layout effect keyed on `open`.
			const ResolveAnimationOnClose = svelte`
				<script lang="ts">
					import { useIsoLayoutEffect } from '../../../src/base/utils/useIsoLayoutEffect.svelte.js';
					let { open, onOpenLayout } = $props();
					useIsoLayoutEffect(
						() => {
							onOpenLayout(open);
						},
						() => [open],
					);
				</script>
			`;

			try {
				await render(
					svelte`
						<script lang="ts">
							let { panelContent, setPanelRef, onOpenLayout, ResolveAnimationOnClose } = $props();
						</script>
						<Collapsible.Root defaultOpen>
							<Collapsible.Trigger>Trigger</Collapsible.Trigger>
							<Collapsible.Panel
								{@attach setPanelRef}
								keepMounted
								style={{ transition: 'height 10s linear' }}
							>
								{#snippet render({ children, ...props }, state)}
									<div {...props}>
										<ResolveAnimationOnClose open={state.open} {onOpenLayout} />
										{@render children?.()}
									</div>
								{/snippet}
								{panelContent}
							</Collapsible.Panel>
						</Collapsible.Root>
					`,
					{
						props: {
							panelContent: PANEL_CONTENT,
							setPanelRef,
							onOpenLayout,
							ResolveAnimationOnClose,
						},
					},
				);

				const panel = screen.getByText(PANEL_CONTENT);

				await act(async () => {
					await waitForAnimationFrame();
				});
				expect(animationStarted).toBe(true);

				fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));
				await flushMicrotasks();

				expect(panel.style.getPropertyValue('--collapsible-panel-height')).toMatch(/px$/);
			} finally {
				animation.cancel();
				abortSpy.mockRestore();
				globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
			}
		});

		it('does not restart the entrance transition when a close animation finishes after reopening', async () => {
			const animationsDisabled = globalThis.BASE_UI_ANIMATIONS_DISABLED;
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			const abortSpy = vi.spyOn(AbortController.prototype, 'abort').mockImplementation(() => {});
			let closeAnimationStarted = false;
			const closeAnimation = new Animation(new KeyframeEffect(null, [], 10_000), document.timeline);
			closeAnimation.play();

			const setPanelRef = (node: HTMLDivElement) => {
				node.getAnimations = () => {
					if (node.hasAttribute('data-ending-style')) {
						closeAnimationStarted = true;
						return [closeAnimation];
					}

					return [];
				};
			};

			try {
				await render(
					svelte`
						<script lang="ts">let { panelContent, setPanelRef } = $props();</script>
						<Collapsible.Root defaultOpen>
							<Collapsible.Trigger>Trigger</Collapsible.Trigger>
							<Collapsible.Panel
								{@attach setPanelRef}
								style={{ transition: 'height 10s linear' }}
							>
								{panelContent}
							</Collapsible.Panel>
						</Collapsible.Root>
					`,
					{ props: { panelContent: PANEL_CONTENT, setPanelRef } },
				);

				const trigger = screen.getByRole('button', { name: 'Trigger' });
				const panel = screen.getByText(PANEL_CONTENT);

				fireEvent.click(trigger);
				await waitFor(() => {
					expect(closeAnimationStarted).toBe(true);
				});

				fireEvent.click(trigger);
				await waitFor(() => {
					expect(panel).toHaveAttribute('data-open');
				});
				await waitFor(() => {
					expect(panel).not.toHaveAttribute('data-starting-style');
				});

				closeAnimation.finish();
				await flushMicrotasks();

				expect(panel).toHaveAttribute('data-open');
				expect(panel).not.toHaveAttribute('data-starting-style');
				expect(screen.getByText(PANEL_CONTENT)).toBe(panel);
			} finally {
				closeAnimation.cancel();
				abortSpy.mockRestore();
				globalThis.BASE_UI_ANIMATIONS_DISABLED = animationsDisabled;
			}
		});
	});

	describe.skipIf(isJSDOM)('CSS animations', () => {
		it('does not run the mount animation when initially open', async () => {
			await render(Styled, {
				props: {
					css: `
						${SLIDE_DOWN_KEYFRAMES}

						.animation-test-panel[data-open] {
							overflow: hidden;
							animation: panel-slide-down 100ms linear;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'animation-test-panel', 'data-testid': 'panel' },
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');

			expect(panel).toHaveAttribute('data-open');
			expect(panel.getAnimations().length).toBe(0);
			expect(getComputedStyle(panel).animationName).toBe('none');
		});

		it('animates on reopen after an initially open panel is removed by the render function', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">let { panelContent, css } = $props();</script>
					{@html '<style>' + css + '</style>'}
					<Collapsible.Root defaultOpen>
						<Collapsible.Trigger>Trigger</Collapsible.Trigger>
						<Collapsible.Panel class="removable-animation-panel" data-testid="panel">
							{#snippet render({ children, ...props }, state)}
								{#if state.open}<div {...props}>{@render children?.()}</div>{/if}
							{/snippet}
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{
					props: {
						panelContent: PANEL_CONTENT,
						css: `
							@keyframes removable-panel-open {
								from {
									opacity: 0;
								}

								to {
									opacity: 1;
								}
							}

							.removable-animation-panel[data-open] {
								animation: removable-panel-open 10s linear;
							}
						`,
					},
				},
			);

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			expect(screen.getByTestId('panel').getAnimations()).toHaveLength(0);

			await user.click(trigger);

			expect(screen.queryByTestId('panel')).toBe(null);

			await user.click(trigger);

			const panel = screen.getByTestId('panel');
			expect(panel).toHaveAttribute('data-open');
			expect(getComputedStyle(panel).animationName).toBe('removable-panel-open');
			expect(panel.getAnimations()).toHaveLength(1);
		});

		it('still animates on close and reopen after being initially open', async () => {
			const { user } = await render(Styled, {
				props: {
					css: `
						${SLIDE_DOWN_KEYFRAMES}
						${SLIDE_UP_KEYFRAMES}

						.animation-test-panel[data-open] {
							overflow: hidden;
							animation: panel-slide-down 100ms linear;
						}

						.animation-test-panel[data-closed] {
							overflow: hidden;
							animation: panel-slide-up 100ms linear;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'animation-test-panel', 'data-testid': 'panel', keepMounted: true },
					panelContent: PANEL_CONTENT,
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const panel = screen.getByTestId('panel');

			expect(panel.getAnimations().length).toBe(0);

			await user.click(trigger);

			// The animation runs only while the panel is closing, so check both in one snapshot.
			await waitFor(() => {
				expect({
					closed: panel.hasAttribute('data-closed'),
					animations: panel.getAnimations().length,
				}).toEqual({ closed: true, animations: 1 });
			});

			await user.click(trigger);

			// The animation runs only while the panel is opening, so check both in one snapshot.
			await waitFor(() => {
				expect({
					open: panel.hasAttribute('data-open'),
					animations: panel.getAnimations().length,
				}).toEqual({ open: true, animations: 1 });
			});
		});

		it('restores measured dimensions before applying a closing keyframe animation', async () => {
			const { user } = await render(Styled, {
				props: {
					css: `
						${SLIDE_UP_KEYFRAMES}

						.closing-animation-panel[data-closed] {
							overflow: hidden;
							animation: panel-slide-up 100ms linear;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'closing-animation-panel', 'data-testid': 'panel' },
					panelContent: PANEL_CONTENT,
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const panel = screen.getByTestId('panel');

			await waitFor(() => {
				expect(panel.style.getPropertyValue('--collapsible-panel-height')).toBe('auto');
			});

			await user.click(trigger);

			// All three hold only while the closing animation runs, so check them in one snapshot.
			await waitFor(() => {
				expect({
					endingStyle: panel.hasAttribute('data-ending-style'),
					height: panel.style.getPropertyValue('--collapsible-panel-height'),
					animations: panel.getAnimations().length,
				}).toEqual({ endingStyle: true, height: expect.stringMatching(/px$/), animations: 1 });
			});
		});

		it('still animates on reopen after being initially open when only open keyframes are defined', async () => {
			const { user } = await render(Styled, {
				props: {
					css: `
						${SLIDE_DOWN_KEYFRAMES}

						.animation-test-panel[data-open] {
							overflow: hidden;
							animation: panel-slide-down 100ms linear;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'animation-test-panel', 'data-testid': 'panel', keepMounted: true },
					panelContent: PANEL_CONTENT,
				},
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const panel = screen.getByTestId('panel');

			expect(panel.getAnimations().length).toBe(0);

			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-closed');
			});

			await user.click(trigger);

			// The animation runs only while the panel is opening, so check both in one snapshot.
			await waitFor(() => {
				expect({
					open: panel.hasAttribute('data-open'),
					animations: panel.getAnimations().length,
				}).toEqual({ open: true, animations: 1 });
			});
		});
	});

	describe('server-side rendering', () => {
		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('suppresses the initial keyframe animation when rendered open', async () => {
			await renderToString(Styled, {
				props: {
					css: `
						${SLIDE_DOWN_KEYFRAMES}

						.animation-test-panel[data-open] {
							animation: panel-slide-down 100ms linear;
						}
					`,
					rootProps: { defaultOpen: true },
					panelProps: { class: 'animation-test-panel', 'data-testid': 'panel' },
					panelContent: PANEL_CONTENT,
				},
			});

			expect(screen.getByTestId('panel').style.animationName).toBe('none');
		});

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('suppresses the initial keyframe animation from inline styles when rendered open', async () => {
			await renderToString(Styled, {
				props: {
					css: SLIDE_DOWN_KEYFRAMES,
					rootProps: { defaultOpen: true },
					panelProps: {
						'data-testid': 'panel',
						style: {
							animationDuration: '100ms',
							animationName: 'panel-slide-down',
							animationTimingFunction: 'linear',
						},
					},
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');

			expect(panel.style.animationName).toBe('none');
			expect(panel.style.animationDuration).toBe('100ms');
		});
	});

	// DIVERGENCE: these cases hide and reveal the panel with React's <Activity>, which keeps a
	// subtree's state while unmounting its effects. Svelte has no counterpart: an `{#if}` block
	// destroys the state with the DOM, so there is no hidden-but-alive panel to reveal.
	describe('React.Activity', () => {
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay open transitions when revealing an initially open panel', () => {});
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay open transitions when revealing a panel opened by the user', () => {});
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay open keyframe animations when revealing an initially open panel', () => {});
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay open keyframe animations when revealing a panel opened by the user', () => {});
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not replay open keyframe animations from inline styles when revealing a panel opened by the user', () => {});
	});

	describe.skipIf(isJSDOM || !('onbeforematch' in window))('interrupted beforematch opens', () => {
		it('keeps the temporary zero animation duration until the panel closes', async () => {
			const { user } = await render(Styled, {
				props: {
					css: `
						${SLIDE_DOWN_KEYFRAMES}
						${SLIDE_UP_KEYFRAMES}

						.animation-test-panel {
							overflow: hidden;
							animation-duration: 123ms;
						}

						.animation-test-panel[data-open] {
							animation-name: panel-slide-down;
						}

						.animation-test-panel[data-closed] {
							animation-name: panel-slide-up;
						}
					`,
					panelProps: {
						class: 'animation-test-panel',
						'data-testid': 'panel',
						hiddenUntilFound: true,
						keepMounted: true,
					},
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });

			fireBeforeMatch(panel);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-open');
			});

			await act(async () => {
				await waitForAnimationFrame();
				await waitForAnimationFrame();
			});

			expect(getComputedStyle(panel).animationDuration).toBe('0s');

			await user.click(trigger);

			// The animation runs only while the panel is closing, so check both in one snapshot.
			await waitFor(() => {
				expect({
					closed: panel.hasAttribute('data-closed'),
					animations: panel.getAnimations().length,
				}).toEqual({ closed: true, animations: 1 });
			});

			expect(getComputedStyle(panel).animationDuration).toBe('0.123s');
		});

		it('restores the transition duration before the first close after a beforematch open', async () => {
			const { user } = await render(Styled, {
				props: {
					css: SLOW_HEIGHT_TRANSITION_CSS,
					panelProps: {
						class: 'transition-test-panel',
						'data-testid': 'panel',
						hiddenUntilFound: true,
						keepMounted: true,
						style: { transitionDuration: '123ms' },
					},
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });

			fireBeforeMatch(panel);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-open');
			});

			await act(async () => {
				await waitForAnimationFrame();
				await waitForAnimationFrame();
			});

			expect(getComputedStyle(panel).transitionDuration).toBe('0s');

			await user.click(trigger);

			// All three hold only while the closing transition runs, so check them in one snapshot.
			await waitFor(() => {
				expect({
					endingStyle: panel.hasAttribute('data-ending-style'),
					transitionDuration: panel.style.transitionDuration,
					animations: panel.getAnimations().length,
				}).toEqual({ endingStyle: true, transitionDuration: '123ms', animations: 1 });
			});
		});

		it('does not suppress a later animated open after a no-motion beforematch open', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { panelContent, css } = $props();
						let motionEnabled = $state(false);
					</script>
					{@html '<style>' + css + '</style>'}

					<button type="button" onclick={() => (motionEnabled = true)}>enable motion</button>

					<Collapsible.Root>
						<Collapsible.Trigger>Trigger</Collapsible.Trigger>
						<Collapsible.Panel
							class={motionEnabled ? 'transition-test-panel' : undefined}
							data-testid="panel"
							hiddenUntilFound
							keepMounted
							style={motionEnabled ? { transitionDuration: '123ms' } : undefined}
						>
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT, css: HEIGHT_TRANSITION_CSS } },
			);

			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const enableMotion = screen.getByRole('button', { name: 'enable motion' });

			fireBeforeMatch(panel);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-open');
			});

			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-closed');
			});

			await user.click(enableMotion);
			fireEvent.click(trigger);

			expect(panel).toHaveAttribute('data-open');
			expect(panel.style.transitionDuration).toBe('123ms');
		});

		// DIVERGENCE: interrupts the instant open by hiding the subtree with React's <Activity>,
		// which has no Svelte counterpart.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('restores the inline transition duration when an instant open is interrupted', () => {});

		it('does not keep a hidden transition running after a hiddenUntilFound panel closes', async () => {
			const { user } = await render(Styled, {
				props: {
					css: `
						.transition-test-panel {
							overflow: hidden;
							height: var(--collapsible-panel-height);
							opacity: 1;
							transition:
								height 1000ms linear,
								opacity 1000ms linear;
						}

						.transition-test-panel[data-starting-style],
						.transition-test-panel[data-ending-style] {
							height: 0;
							opacity: 0;
						}
					`,
					panelProps: {
						class: 'transition-test-panel',
						'data-testid': 'panel',
						hiddenUntilFound: true,
					},
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });

			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('data-open');
			});

			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('hidden', 'until-found');
			});

			await act(async () => {
				await waitForAnimationFrame();
				await waitForAnimationFrame();
			});

			expect(
				panel.getAnimations().filter((animation) => animation.playState !== 'finished').length,
			).toBe(0);
			expect(getComputedStyle(panel).opacity).toBe('0');
		});
	});

	// we test firefox in browserstack which does not support this yet
	describe.skipIf(!('onbeforematch' in window) || isJSDOM)('prop: hiddenUntilFound', () => {
		it('does not open or suppress the next trigger open when beforematch is canceled', async () => {
			const handleOpenChange = vi.fn(
				(_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
					if (eventDetails.reason === REASONS.none) {
						eventDetails.cancel();
					}
				},
			);

			const { user } = await render(Styled, {
				props: {
					css: SLOW_HEIGHT_TRANSITION_CSS,
					rootProps: { onOpenChange: handleOpenChange },
					panelProps: {
						class: 'transition-test-panel',
						'data-testid': 'panel',
						hiddenUntilFound: true,
						keepMounted: true,
						// Verifies canceled beforematch does not install the temporary 0s override.
						style: { transitionDuration: '123ms' },
					},
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });

			fireBeforeMatch(panel);
			// The browser drops `hidden` as part of revealing the match, regardless of
			// what the event handler decided.
			panel.removeAttribute('hidden');

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(panel).toHaveAttribute('data-closed');
			// A canceled reveal must leave the collapsed styles in place.
			expect(panel).toHaveAttribute('data-starting-style');
			expect(getComputedStyle(panel).height).toBe('0px');

			// A canceled reveal must also stay hidden and searchable.
			await waitFor(() => {
				expect(panel).toHaveAttribute('hidden', 'until-found');
			});

			await user.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledTimes(2);
			expect(panel).toHaveAttribute('data-open');
			expect(panel.style.transitionDuration).toBe('123ms');
		});

		it('expands the panel while beforematch is being dispatched', async () => {
			await render(Styled, {
				props: {
					css: SLOW_HEIGHT_TRANSITION_CSS,
					panelProps: {
						class: 'transition-test-panel',
						'data-testid': 'panel',
						hiddenUntilFound: true,
					},
					panelContent: PANEL_CONTENT,
				},
			});

			const panel = screen.getByTestId('panel');

			expect(panel).toHaveAttribute('data-starting-style');

			let startingStyleWhenRevealed: boolean | undefined;
			let heightWhenRevealed: string | undefined;

			// Registered after the component's own listener, so this observes the panel
			// from where the browser does: the same task, once `beforematch` handling is
			// done. The browser drops `hidden` and measures the match there, and a panel
			// still holding its collapsed starting styles measures as zero-sized.
			panel.addEventListener('beforematch', () => {
				startingStyleWhenRevealed = panel.hasAttribute('data-starting-style');
				panel.removeAttribute('hidden');
				heightWhenRevealed = getComputedStyle(panel).height;
			});

			fireBeforeMatch(panel);

			expect(startingStyleWhenRevealed).toBe(false);
			expect(heightWhenRevealed).not.toBe('0px');
		});

		// DIVERGENCE: `open` is bindable, so the change is written back to the unbound prop and the
		// popup takes it. Base UI keeps the prop until the parent updates it.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('re-collapses the panel when the open state never arrives', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						import { REASONS } from '../../../src/base/react/internals/reasons.js';
						let { panelContent, css } = $props();
						let open = $state(false);
						let renderCount = $state(0);
					</script>
					{@html '<style>' + css + '</style>'}

					<button type="button" onclick={() => (renderCount += 1)}>Rerender</button>

					<Collapsible.Root
						{open}
						onOpenChange={(nextOpen, eventDetails) => {
							// Opts out of find-in-page reveals while still honoring the trigger.
							if (eventDetails.reason === REASONS.none) {
								return;
							}

							open = nextOpen;
						}}
					>
						<Collapsible.Trigger>Trigger</Collapsible.Trigger>
						<!-- Svelte: a state change re-renders only what reads it, so the panel reads the
							counter to stand in for React re-rendering it with the same props. -->
						<Collapsible.Panel
							class="transition-test-panel"
							data-testid="panel"
							data-render-count={renderCount}
							hiddenUntilFound
							style={{ transitionDuration: '123ms' }}
						>
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT, css: SLOW_HEIGHT_TRANSITION_CSS } },
			);

			const panel = screen.getByTestId('panel');

			expect(panel).toHaveAttribute('data-starting-style');

			fireBeforeMatch(panel);
			// The browser drops `hidden` as part of revealing the match.
			panel.removeAttribute('hidden');

			// The framework renders the same props while the panel stays closed, so it cannot
			// restore the collapsed styles or the `hidden` state on its own.
			await waitFor(() => {
				expect(panel).toHaveAttribute('hidden', 'until-found');
			});
			expect(panel).toHaveAttribute('data-starting-style');
			expect(getComputedStyle(panel).height).toBe('0px');

			await user.click(screen.getByRole('button', { name: 'Rerender' }));

			expect(panel).toHaveAttribute('data-starting-style');
			expect(getComputedStyle(panel).height).toBe('0px');

			// The reveal never opened the panel, so it must not consume the motion of the
			// next ordinary open.
			await user.click(screen.getByRole('button', { name: 'Trigger' }));

			expect(panel).toHaveAttribute('data-open');
			expect(getComputedStyle(panel).transitionDuration).toBe('0.123s');
		});

		// DIVERGENCE: `open` is bindable, so the change is written back to the unbound prop and the
		// popup takes it. Base UI keeps the prop until the parent updates it.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('re-collapses a keyframe panel when the open state never arrives', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						import { REASONS } from '../../../src/base/react/internals/reasons.js';
						let { panelContent, css } = $props();
						let open = $state(false);
					</script>
					{@html '<style>' + css + '</style>'}

					<Collapsible.Root
						{open}
						onOpenChange={(nextOpen, eventDetails) => {
							// Opts out of find-in-page reveals while still honoring the trigger.
							if (eventDetails.reason === REASONS.none) {
								return;
							}

							open = nextOpen;
						}}
					>
						<Collapsible.Trigger>Trigger</Collapsible.Trigger>
						<Collapsible.Panel class="animation-test-panel" data-testid="panel" hiddenUntilFound>
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{
					props: {
						panelContent: PANEL_CONTENT,
						css: `
							@keyframes test-panel-slide-down {
								from { height: 0; }
								to { height: var(--collapsible-panel-height); }
							}

							@keyframes test-panel-slide-up {
								from { height: var(--collapsible-panel-height); }
								to { height: 0; }
							}

							.animation-test-panel {
								overflow: hidden;
							}

							.animation-test-panel[data-open] {
								animation: test-panel-slide-down 100ms ease-out;
							}

							.animation-test-panel[data-closed] {
								animation: test-panel-slide-up 100ms ease-in;
							}
						`,
					},
				},
			);

			const panel = screen.getByTestId('panel');
			const trigger = screen.getByRole('button', { name: 'Trigger' });

			// A full open/close cycle reaches the steady state where the closed panel
			// no longer carries `data-starting-style` (keyframe panels only hold it
			// until the animation type has been detected).
			await user.click(trigger);
			await user.click(trigger);

			await waitFor(() => {
				expect(panel).toHaveAttribute('hidden', 'until-found');
			});
			expect(panel).not.toHaveAttribute('data-starting-style');

			fireBeforeMatch(panel);
			// The browser drops `hidden` as part of revealing the match.
			panel.removeAttribute('hidden');

			// The panel returns to the fully closed state without gaining attributes
			// the framework does not render for it.
			await waitFor(() => {
				expect(panel).toHaveAttribute('hidden', 'until-found');
			});
			expect(panel).not.toHaveAttribute('data-starting-style');

			// The reveal never opened the panel, so it must not consume the motion of
			// the next ordinary open.
			await user.click(trigger);

			expect(panel).toHaveAttribute('data-open');
			expect(getComputedStyle(panel).animationDuration).toBe('0.1s');
			expect(panel.getAnimations().length).toBeGreaterThan(0);
		});

		it('uses `hidden="until-found" to hide panel when true', async () => {
			const handleOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { panelContent, handleOpenChange } = $props();</script>
					<Collapsible.Root defaultOpen={false} onOpenChange={handleOpenChange}>
						<Collapsible.Trigger />
						<Collapsible.Panel hiddenUntilFound keepMounted>{panelContent}</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT, handleOpenChange } },
			);

			const panel = screen.getByText(PANEL_CONTENT);

			fireBeforeMatch(panel);

			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(panel).toHaveAttribute('data-open');
		});
	});
});
