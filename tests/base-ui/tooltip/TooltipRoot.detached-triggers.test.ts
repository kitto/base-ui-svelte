// Ported from mui/base-ui packages/react/src/tooltip/root/TooltipRoot.detached-triggers.test.tsx @ v1.9.0
//
// The `render` prop that counts renders becomes a `{@const}` in the render snippet, which re-runs
// whenever the props the part hands the snippet change. React's `createRoot().render()` outside
// `act` becomes Svelte's `mount()` without a flush.
import { vi, expect, describe, beforeEach, it } from 'vitest';
import { mount, unmount } from 'svelte';
import { Tooltip } from '../../../src/index.js';
import type { TooltipRootChangeEventDetails } from '../../../src/index.js';
import {
	act,
	createRenderer,
	detachedTriggersConformanceTests,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	resetBrowserPointer,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Tooltip.Root />', () => {
	// Tests here leave the real pointer resting on a trigger, which the next render would put a
	// fresh trigger under, opening the tooltip before the test interacts.
	beforeEach(resetBrowserPointer);

	beforeEach(async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;

		await act(async () => {
			document.body.click();
		});

		// Wait for all tooltips to unmount (`expect` is not allowed outside test blocks)
		await waitFor(() => {
			const tooltips = document.querySelectorAll('[data-open]');
			if (tooltips.length > 0) {
				throw new Error(`${tooltips.length} tooltips still mounted`);
			}
		});
	});

	const { render } = createRenderer();

	// DIVERGENCE: suspends the trigger with React.Suspense during hydration. Svelte has no Suspense.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('keeps a default-open root open until its detached trigger hydrates', async () => {});

	// PENDING(ssr-harness): hydrates a server-rendered root and a separately server-rendered trigger.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('keeps an open root open when ownership moves to a trigger that has not hydrated', async () => {});

	detachedTriggersConformanceTests({
		render,
		createHandle: Tooltip.createHandle,
		Root: Tooltip.Root,
		Trigger: Tooltip.Trigger,
		Portal: Tooltip.Portal,
		Positioner: Tooltip.Positioner,
		Popup: Tooltip.Popup,
		Viewport: Tooltip.Viewport,
		// Keeps the real browser pointer from hovering the triggers; the suite dispatches the events.
		triggerProps: { delay: 0, style: 'pointer-events: none' },
		openInteractions: ['hover', 'focus'],
		ariaExpanded: false,
		throwOnMissingTrigger: true,
	});

	describe('does not re-render inactive triggers', () => {
		async function renderTooltip() {
			const handle = Tooltip.createHandle();
			const bystander = { renders: 0 };

			await render(
				svelte`
					<script lang="ts">
						let { handle, bystander } = $props();
						const countRender = (props: Record<string, unknown>) => {
							for (const key of Object.keys(props)) void props[key];
							bystander.renders += 1;
							return true;
						};
					</script>
					<div>
						<Tooltip.Trigger {handle} id="trigger-1" delay={0} closeDelay={0}>Trigger 1</Tooltip.Trigger>
						<Tooltip.Trigger {handle} id="trigger-2" delay={0} closeDelay={0}>Trigger 2</Tooltip.Trigger>
						<Tooltip.Trigger {handle} id="trigger-3">
							{#snippet render({ children, ...props })}
								{@const rendered = countRender(props)}
								<button {...props} data-rendered={rendered}>{@render children?.()}</button>
							{/snippet}
							Trigger 3
						</Tooltip.Trigger>
						<Tooltip.Root {handle}>
							<Tooltip.Portal>
								<Tooltip.Positioner>
									<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
								</Tooltip.Positioner>
							</Tooltip.Portal>
						</Tooltip.Root>
					</div>
				`,
				{ props: { handle, bystander } },
			);

			bystander.renders = 0;
			return {
				handle,
				bystander,
				trigger1: screen.getByRole('button', { name: 'Trigger 1' }),
				trigger2: screen.getByRole('button', { name: 'Trigger 2' }),
			};
		}

		async function expectOpenedBy(trigger: HTMLElement) {
			expect(await screen.findByTestId('popup')).not.toBe(null);
			await waitFor(() => {
				expect(trigger).toHaveAttribute('data-popup-open');
			});
		}

		async function expectClosed(trigger: HTMLElement) {
			await waitFor(() => {
				expect(screen.queryByTestId('popup')).toBe(null);
			});
			expect(trigger).not.toHaveAttribute('data-popup-open');
		}

		it('when opened and closed imperatively', async () => {
			const { handle, bystander, trigger1 } = await renderTooltip();

			async function openAndClose() {
				await act(() => handle.open('trigger-1'));
				await expectOpenedBy(trigger1);
				await act(() => handle.close());
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
			expect(bystander.renders).toBe(0);
		});

		it('when the popup moves to another trigger', async () => {
			const { handle, bystander, trigger1, trigger2 } = await renderTooltip();

			await act(() => handle.open('trigger-1'));
			await expectOpenedBy(trigger1);
			await act(() => handle.open('trigger-2'));
			await expectOpenedBy(trigger2);
			expect(trigger1).not.toHaveAttribute('data-popup-open');
			await act(() => handle.close());
			await expectClosed(trigger2);

			expect(bystander.renders).toBe(0);
		});

		it('when focus opens and closes the popup', async () => {
			const { bystander, trigger1 } = await renderTooltip();

			async function openAndClose() {
				await act(async () => trigger1.focus());
				await expectOpenedBy(trigger1);
				await act(async () => trigger1.blur());
				await expectClosed(trigger1);
			}

			await openAndClose();
			await openAndClose();
			expect(bystander.renders).toBe(0);
		});

		it('when hover opens and closes the popup', async () => {
			const { bystander, trigger1, trigger2 } = await renderTooltip();

			fireEvent.mouseEnter(trigger1);
			fireEvent.mouseMove(trigger1);
			await expectOpenedBy(trigger1);
			fireEvent.mouseLeave(trigger1);
			fireEvent.mouseEnter(trigger2);
			fireEvent.mouseMove(trigger2);
			await expectOpenedBy(trigger2);
			fireEvent.mouseLeave(trigger2);
			await expectClosed(trigger2);

			expect(bystander.renders).toBe(0);
		});
	});

	it('closes a cursor-tracking tooltip when an inactive trigger is pressed', async () => {
		const handle = Tooltip.createHandle();

		await render(
			svelte`
				<script lang="ts">let { handle } = $props();</script>
				<div>
					<Tooltip.Trigger {handle} id="trigger-1">Trigger 1</Tooltip.Trigger>
					<Tooltip.Trigger {handle} id="trigger-2">Trigger 2</Tooltip.Trigger>
					<Tooltip.Root {handle} trackCursorAxis="both">
						<Tooltip.Portal>
							<Tooltip.Positioner>
								<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
							</Tooltip.Positioner>
						</Tooltip.Portal>
					</Tooltip.Root>
				</div>
			`,
			{ props: { handle } },
		);

		await act(() => handle.open('trigger-1'));
		expect(await screen.findByTestId('popup')).not.toBe(null);

		const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
		fireEvent.pointerDown(trigger2, { pointerType: 'touch' });
		fireEvent.click(trigger2);

		await waitFor(() => {
			expect(screen.queryByTestId('popup')).toBe(null);
		});
	});

	describe.skipIf(isJSDOM)('handle-backed root ownership', () => {
		it('keeps a default-open root open while a detached trigger migrates after the initial commit', async () => {
			const handle = Tooltip.createHandle();
			const onOpenChange = vi.fn();
			const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
			const container = document.createElement('div');
			document.body.appendChild(container);

			const App = svelte`
				<script lang="ts">let { handle, onOpenChange } = $props();</script>
				<Tooltip.Root {handle} defaultOpen defaultTriggerId="trigger" {onOpenChange}>
					<Tooltip.Portal>
						<Tooltip.Positioner>
							<Tooltip.Popup data-testid="default-open-content">Content</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				</Tooltip.Root>
				<Tooltip.Trigger {handle} id="trigger">Trigger</Tooltip.Trigger>
			`;

			let isOpen = false;
			let popupIsOpen = false;
			let unexpectedErrors: unknown[][] = [];
			const instance = mount(App, {
				target: container,
				props: { handle, onOpenChange },
			});

			try {
				// Mounting without a flush keeps the browser's native ordering between the Root's
				// "lost trigger" microtask and the trigger's registration.
				await waitFor(() => {
					expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute(
						'data-popup-open',
					);
				});

				isOpen = handle.isOpen;
				popupIsOpen =
					document
						.querySelector('[data-testid="default-open-content"]')
						?.hasAttribute('data-open') ?? false;
			} finally {
				await unmount(instance);
				container.remove();
				unexpectedErrors = consoleError.mock.calls;
				consoleError.mockRestore();
			}

			expect(unexpectedErrors).toEqual([]);
			expect(isOpen).toBe(true);
			expect(popupIsOpen).toBe(true);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	describe.skipIf(isJSDOM)('multiple triggers within Root', () => {
		it('hands off open state and payload to a trigger with its own DOM id while open', async () => {
			await render(svelte`
				<Tooltip.Root>
					{#snippet children({ payload })}
						<Tooltip.Trigger payload={1} delay={0} closeDelay={0} style="pointer-events: none">
							Trigger 1
						</Tooltip.Trigger>
						<Tooltip.Trigger payload={2} delay={0} closeDelay={0} style="pointer-events: none">
							{#snippet render({ children, ...props })}
								<button {...props} id="custom-button" type="button">{@render children?.()}</button>
							{/snippet}
							Trigger 2
						</Tooltip.Trigger>

						<Tooltip.Portal>
							<Tooltip.Positioner>
								<Tooltip.Popup>
									<span data-testid="content">{payload}</span>
								</Tooltip.Popup>
							</Tooltip.Positioner>
						</Tooltip.Portal>
					{/snippet}
				</Tooltip.Root>
			`);

			const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			// Focus handoff keeps the popup open across the switch, so `open`/`triggerCount` do not change.
			await act(async () => trigger1.focus());
			await flushMicrotasks();
			expect(screen.getByTestId('content').textContent).toBe('1');

			await act(async () => trigger2.focus());
			await flushMicrotasks();
			expect(trigger2).toHaveAttribute('data-popup-open');
			expect(screen.getByTestId('content').textContent).toBe('2');
		});

		const RemovableFirstTrigger = svelte`
			<script lang="ts">
				let { onOpenChange, api } = $props();
				let showFirstTrigger = $state(true);
				api.removeFirstTrigger = () => {
					showFirstTrigger = false;
				};
			</script>
			<div style="padding: 50px">
				<Tooltip.Root defaultOpen defaultTriggerId="trigger-1" {onOpenChange}>
					{#snippet children({ payload })}
						<div style="display: flex; gap: 120px">
							{#if showFirstTrigger}
								<Tooltip.Trigger id="trigger-1" payload={1} delay={0}>Trigger 1</Tooltip.Trigger>
							{/if}
							<Tooltip.Trigger id="trigger-2" payload={2} delay={0}>Trigger 2</Tooltip.Trigger>
						</div>

						<Tooltip.Portal>
							<Tooltip.Positioner side="bottom" align="start">
								<Tooltip.Popup>
									<span data-testid="content">{payload}</span>
								</Tooltip.Popup>
							</Tooltip.Positioner>
						</Tooltip.Portal>
					{/snippet}
				</Tooltip.Root>
			</div>
		`;

		it('should close when the active trigger unmounts', async () => {
			const api = { removeFirstTrigger: () => {} };

			await render(RemovableFirstTrigger, { props: { api } });

			expect(await screen.findByTestId('content')).toHaveTextContent('1');

			await act(async () => api.removeFirstTrigger());

			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			await waitFor(() => {
				expect(screen.queryByTestId('content')).toBe(null);
			});
			expect(screen.queryByRole('button', { name: 'Trigger 1' })).toBe(null);
			expect(trigger2).not.toHaveAttribute('data-popup-open');
		});

		it('should remain open when the active trigger unmount close is canceled', async () => {
			const api = { removeFirstTrigger: () => {} };
			const onOpenChange = vi.fn((nextOpen: boolean, details: TooltipRootChangeEventDetails) => {
				if (!nextOpen) {
					details.cancel();
				}
			});

			await render(RemovableFirstTrigger, { props: { api, onOpenChange } });

			expect(await screen.findByTestId('content')).toHaveTextContent('1');

			await act(async () => api.removeFirstTrigger());

			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			await waitFor(() => {
				expect(onOpenChange).toHaveBeenCalledWith(
					false,
					expect.objectContaining({ reason: 'none' }),
				);
			});
			expect(screen.queryByRole('button', { name: 'Trigger 1' })).toBe(null);
			expect(trigger2).not.toHaveAttribute('data-popup-open');
			expect(screen.getByTestId('content')).toHaveTextContent('1');
		});
	});

	describe.skipIf(isJSDOM)('multiple detached triggers', () => {
		it('should close when focusing a disabled trigger while another trigger is open', async () => {
			const testTooltip = Tooltip.createHandle<number>();
			await render(
				svelte`
					<script lang="ts">let { testTooltip } = $props();</script>
					<div>
						<Tooltip.Trigger handle={testTooltip} payload={1}>Trigger 1</Tooltip.Trigger>
						<Tooltip.Trigger handle={testTooltip} payload={2} disabled>Trigger 2</Tooltip.Trigger>

						<Tooltip.Root handle={testTooltip}>
							{#snippet children({ payload })}
								<Tooltip.Portal>
									<Tooltip.Positioner>
										<Tooltip.Popup>
											<span data-testid="content">{payload}</span>
										</Tooltip.Popup>
									</Tooltip.Positioner>
								</Tooltip.Portal>
							{/snippet}
						</Tooltip.Root>
					</div>
				`,
				{ props: { testTooltip } },
			);

			const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			await act(async () => trigger1.focus());
			await flushMicrotasks();
			expect(screen.getByTestId('content').textContent).toBe('1');

			await act(async () => trigger2.focus());
			await flushMicrotasks();
			await waitFor(() => {
				expect(screen.queryByTestId('content')).toBe(null);
			});
			expect(trigger2).not.toHaveAttribute('data-popup-open');
		});

		it('should close when the active detached trigger unmounts', async () => {
			const testTooltip = Tooltip.createHandle<number>();
			const api = { removeFirstTrigger: () => {} };

			await render(
				svelte`
					<script lang="ts">
						let { testTooltip, api } = $props();
						let showFirstTrigger = $state(true);
						api.removeFirstTrigger = () => {
							showFirstTrigger = false;
						};
					</script>
					<div style="padding: 50px">
						<div style="display: flex; gap: 120px">
							{#if showFirstTrigger}
								<Tooltip.Trigger handle={testTooltip} id="trigger-1" payload={1} delay={0}>
									Trigger 1
								</Tooltip.Trigger>
							{/if}
							<Tooltip.Trigger handle={testTooltip} id="trigger-2" payload={2} delay={0}>
								Trigger 2
							</Tooltip.Trigger>
						</div>

						<Tooltip.Root handle={testTooltip} defaultOpen defaultTriggerId="trigger-1">
							{#snippet children({ payload })}
								<Tooltip.Portal>
									<Tooltip.Positioner side="bottom" align="start">
										<Tooltip.Popup>
											<span data-testid="content">{payload}</span>
										</Tooltip.Popup>
									</Tooltip.Positioner>
								</Tooltip.Portal>
							{/snippet}
						</Tooltip.Root>
					</div>
				`,
				{ props: { testTooltip, api } },
			);

			expect(await screen.findByTestId('content')).toHaveTextContent('1');

			await act(async () => api.removeFirstTrigger());

			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			await waitFor(() => {
				expect(screen.queryByTestId('content')).toBe(null);
			});
			expect(screen.queryByRole('button', { name: 'Trigger 1' })).toBe(null);
			expect(trigger2).not.toHaveAttribute('data-popup-open');
		});

		it('should close when hovering a disabled trigger while another trigger is open', async () => {
			const testTooltip = Tooltip.createHandle<number>();
			await render(
				svelte`
					<script lang="ts">let { testTooltip } = $props();</script>
					<div>
						<Tooltip.Trigger handle={testTooltip} payload={1} delay={0} style="pointer-events: none">
							Trigger 1
						</Tooltip.Trigger>
						<Tooltip.Trigger handle={testTooltip} payload={2} disabled style="pointer-events: none">
							Trigger 2
						</Tooltip.Trigger>

						<Tooltip.Root handle={testTooltip}>
							{#snippet children({ payload })}
								<Tooltip.Portal>
									<Tooltip.Positioner>
										<Tooltip.Popup>
											<span data-testid="content">{payload}</span>
										</Tooltip.Popup>
									</Tooltip.Positioner>
								</Tooltip.Portal>
							{/snippet}
						</Tooltip.Root>
					</div>
				`,
				{ props: { testTooltip } },
			);

			const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			fireEvent.mouseEnter(trigger1);
			fireEvent.mouseMove(trigger1);
			await waitFor(() => {
				expect(screen.getByTestId('content').textContent).toBe('1');
			});

			fireEvent.mouseLeave(trigger1);
			fireEvent.mouseEnter(trigger2);
			fireEvent.mouseMove(trigger2);
			await waitFor(() => {
				expect(screen.queryByTestId('content')).toBe(null);
			});
			expect(trigger2).not.toHaveAttribute('data-popup-open');
		});

		it('should switch to a rendered disabled button trigger when trigger hover is enabled', async () => {
			const testTooltip = Tooltip.createHandle<number>();
			await render(
				svelte`
					<script lang="ts">let { testTooltip } = $props();</script>
					<div>
						<Tooltip.Trigger handle={testTooltip} payload={1} delay={0} style="pointer-events: none">
							Trigger 1
						</Tooltip.Trigger>
						<Tooltip.Trigger handle={testTooltip} payload={2} delay={0} style="pointer-events: none">
							{#snippet render(props)}
								<button {...props} type="button" disabled>Trigger 2</button>
							{/snippet}
						</Tooltip.Trigger>

						<Tooltip.Root handle={testTooltip}>
							{#snippet children({ payload })}
								<Tooltip.Portal>
									<Tooltip.Positioner>
										<Tooltip.Popup>
											<span data-testid="content">{payload}</span>
										</Tooltip.Popup>
									</Tooltip.Positioner>
								</Tooltip.Portal>
							{/snippet}
						</Tooltip.Root>
					</div>
				`,
				{ props: { testTooltip } },
			);

			const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			fireEvent.mouseEnter(trigger1);
			fireEvent.mouseMove(trigger1);
			await waitFor(() => {
				expect(screen.getByTestId('content').textContent).toBe('1');
			});

			fireEvent.mouseLeave(trigger1);
			fireEvent.mouseEnter(trigger2);
			fireEvent.mouseMove(trigger2);
			await waitFor(() => {
				expect(screen.getByTestId('content').textContent).toBe('2');
			});
			await waitFor(() => {
				expect(trigger2).toHaveAttribute('data-popup-open');
			});
		});
	});
});
