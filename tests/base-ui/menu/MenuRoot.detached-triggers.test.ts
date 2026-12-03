// Ported from mui/base-ui packages/react/src/menu/root/MenuRoot.detached-triggers.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import {
	act,
	createRenderer,
	detachedTriggersConformanceTests,
	fireEvent,
	ignoreActWarnings,
	isJSDOM,
	screen,
	svelte,
	wait,
	waitFor,
} from '../../utils/index.js';

const transitionStyles = (switchDuration: number) => `
	.positioner {
		transition:
			top ${switchDuration}ms linear,
			left ${switchDuration}ms linear,
			transform ${switchDuration}ms linear;
	}

	.popup {
		opacity: 1;
		transition: opacity 250ms linear;
	}

	.popup[data-ending-style] {
		opacity: 0;
	}

	.positioner[data-instant],
	.popup[data-instant] {
		transition: none;
	}
`;

describe('<MenuRoot />', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	detachedTriggersConformanceTests({
		render,
		createHandle: Menu.createHandle,
		Root: Menu.Root,
		Trigger: Menu.Trigger,
		Portal: Menu.Portal,
		Positioner: Menu.Positioner,
		Popup: Menu.Popup,
		Viewport: Menu.Viewport,
		openInteractions: ['click'],
		ariaExpanded: true,
		throwOnMissingTrigger: true,
	});

	describe.skipIf(isJSDOM)('multiple detached triggers', () => {
		/**
		 * Mirrors the Popover detached-trigger hover fixture: two detached hover
		 * triggers with a real position transition on the positioner and a real exit
		 * transition on the popup, handed off from trigger 1 to trigger 2 so
		 * `instantType` is `trigger-change`.
		 */
		async function renderHoverDetachedTriggers({
			settleTriggerChange = true,
		}: {
			/**
			 * Set to `false` to return while the positioner is still animating to the
			 * new trigger, so the delayed `trigger-change` restoration is still pending.
			 */
			settleTriggerChange?: boolean;
		} = {}) {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const testMenu = Menu.createHandle<number>();
			const instantsWhileEnding: (string | undefined)[] = [];

			const utils = await render(
				svelte`
					<script lang="ts">
						let { testMenu, instantsWhileEnding, css } = $props();
						function record(state: { transitionStatus?: string; instant?: string }) {
							if (state.transitionStatus === 'ending') {
								instantsWhileEnding.push(state.instant);
							}
							return '';
						}
					</script>
					<div style="position: relative; width: 400px; height: 200px">
						{@html '<style>' + css + '</style>'}

						<Menu.Trigger
							handle={testMenu}
							payload={1}
							openOnHover
							delay={0}
							style="position: absolute; top: 20px; left: 20px"
						>
							Trigger 1
						</Menu.Trigger>
						<Menu.Trigger
							handle={testMenu}
							payload={2}
							openOnHover
							delay={0}
							style="position: absolute; top: 20px; left: 220px"
						>
							Trigger 2
						</Menu.Trigger>

						<Menu.Root handle={testMenu}>
							{#snippet children({ payload })}
								<Menu.Portal>
									<Menu.Positioner data-testid="positioner" class="positioner">
										<Menu.Popup data-testid="popup" class="popup">
											{#snippet render({ children, ...props }, state)}
												<div {...props} data-recorded={record(state)}>{@render children?.()}</div>
											{/snippet}
											<Menu.Item data-testid="content">{payload}</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							{/snippet}
						</Menu.Root>
					</div>
				`,
				{ props: { testMenu, instantsWhileEnding, css: transitionStyles(120) } },
			);

			const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			await utils.user.hover(trigger1);
			await waitFor(() => {
				expect(screen.getByTestId('content').textContent).toBe('1');
			});
			// DIVERGENCE: Base UI hovers the second trigger straight away. While the
			// popup is still `starting` the positioner renders `transition: none`, so a
			// switch landing in that first frame moves without a transition and there
			// is nothing for the tests below to observe. Wait for the open to settle,
			// as any real pointer would.
			await waitFor(() => {
				expect(screen.getByTestId('popup')).not.toHaveAttribute('data-starting-style');
			});

			await utils.user.hover(trigger2);
			await waitFor(() => {
				expect(screen.getByTestId('content').textContent).toBe('2');
			});

			if (settleTriggerChange) {
				await waitFor(() => {
					// oxlint-disable-next-line vitest/no-conditional-expect -- helper option, as in Base UI
					expect(screen.getByTestId('popup')).toHaveAttribute('data-instant', 'trigger-change');
				});
			}

			// The handoff itself legitimately renders `trigger-change` while closing
			// the previous trigger's popup. Only the close that follows matters.
			instantsWhileEnding.length = 0;

			return {
				...utils,
				trigger1,
				trigger2,
				instantsWhileEnding,
				popup: screen.getByTestId('popup'),
			};
		}

		it('does not apply the trigger-change instant to a hover close after switching triggers', async () => {
			const { user, trigger2, popup, instantsWhileEnding } = await renderHoverDetachedTriggers();

			await user.unhover(trigger2);
			await waitFor(() => {
				expect(popup).toHaveAttribute('data-ending-style');
			});

			expect(instantsWhileEnding).not.toContain('trigger-change');
		});

		// DIVERGENCE: `open` is bindable, so the change is written back to the unbound prop and the
		// popup takes it. Base UI keeps the prop until the parent updates it.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not restore the trigger-change instant when a controlled close commits late', async () => {
			// A controlled consumer can accept the close but commit `open={false}`
			// later. That commit goes straight through the prop without passing back
			// through `setOpen`, so a `trigger-change` restored in the meantime would
			// never be cleared and would collapse the exit transition.
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const recorder = {
				instantsWhileEnding: [] as (string | undefined)[],
				// Renders between the close request and its late commit. The restoration
				// has to land in this window, or the test isn't exercising the race.
				instantsWhileClosePending: [] as (string | undefined)[],
				openedTriggerIds: [] as (string | undefined)[],
				closeRequested: false,
			};
			const switchDuration = 200;
			const commitDelay = 400;

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { recorder, css, commitDelay } = $props();
						let open = $state(false);
						let activeTrigger = $state<string | null>(null);
						function record(state: { transitionStatus?: string; instant?: string }) {
							if (state.transitionStatus === 'ending') {
								recorder.instantsWhileEnding.push(state.instant);
							} else if (recorder.closeRequested) {
								recorder.instantsWhileClosePending.push(state.instant);
							}
							return '';
						}
					</script>
					<div style="position: relative; width: 400px; height: 200px">
						{@html '<style>' + css + '</style>'}

						<Menu.Root
							{open}
							triggerId={activeTrigger}
							onOpenChange={(nextOpen, details) => {
								if (nextOpen) {
									recorder.openedTriggerIds.push(details.trigger?.id);
									activeTrigger = details.trigger?.id ?? null;
									open = true;
									return;
								}

								recorder.closeRequested = true;
								setTimeout(() => (open = false), commitDelay);
							}}
						>
							<Menu.Trigger
								id="trigger-1"
								openOnHover
								delay={0}
								style="position: absolute; top: 20px; left: 20px"
							>
								Trigger 1
							</Menu.Trigger>
							<Menu.Trigger
								id="trigger-2"
								openOnHover
								delay={0}
								style="position: absolute; top: 20px; left: 220px"
							>
								Trigger 2
							</Menu.Trigger>

							<Menu.Portal>
								<Menu.Positioner data-testid="positioner" class="positioner">
									<Menu.Popup data-testid="popup" class="popup">
										{#snippet render({ children, ...props }, state)}
											<div {...props} data-recorded={record(state)}>{@render children?.()}</div>
										{/snippet}
										<Menu.Item>Item</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</div>
				`,
				{ props: { recorder, css: transitionStyles(switchDuration), commitDelay } },
			);

			const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
			const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

			await user.hover(trigger1);
			await waitFor(() => {
				expect(screen.queryByTestId('popup')).not.toBe(null);
			});

			// Let the first open settle so moving to trigger 2 is a real switch.
			await act(async () => {
				await new Promise((resolve) => {
					setTimeout(resolve, 100);
				});
			});

			await user.hover(trigger2);
			// Request the close while the switch is still animating.
			await user.unhover(trigger2);

			await waitFor(
				() => {
					expect(recorder.instantsWhileEnding.length).toBeGreaterThan(0);
				},
				{ timeout: 2000 },
			);

			expect(recorder.openedTriggerIds).toEqual(['trigger-1', 'trigger-2']);
			expect(recorder.instantsWhileClosePending).toContain('trigger-change');
			expect(recorder.instantsWhileEnding).not.toContain('trigger-change');
		});

		it('does not restore the trigger-change instant after a hover close has started', async () => {
			const { user, trigger2, popup } = await renderHoverDetachedTriggers({
				settleTriggerChange: false,
			});

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expect(positioner.getAnimations().length).toBeGreaterThan(0);
			});
			const switchAnimations = positioner.getAnimations();

			await user.unhover(trigger2);
			await waitFor(() => {
				expect(popup).toHaveAttribute('data-ending-style');
			});

			await act(async () => {
				await Promise.all(switchAnimations.map((animation) => animation.finished));
			});

			// Still mid-exit: the stale callback must not have marked it instant and
			// collapsed the transition.
			expect(screen.getByTestId('popup')).toBe(popup);
			expect(popup).toHaveAttribute('data-ending-style');
			expect(popup).not.toHaveAttribute('data-instant');
		});
	});

	describe.skipIf(isJSDOM)('nested menus', () => {
		describe.each([{ mode: 'contained' as const }, { mode: 'detached' as const }])(
			'with $mode triggers',
			({ mode }) => {
				it('supports keyboard navigation regardless of which trigger opened the menu', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TwoTriggerMenu from './fixtures/TwoTriggerMenu.svelte';
								let { mode } = $props();
							</script>
							<TwoTriggerMenu {mode}>
								<Menu.Portal>
									<Menu.Positioner data-testid="menu">
										<Menu.Popup>
											<Menu.Item>Standalone</Menu.Item>
											<Menu.SubmenuRoot>
												<Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
												<Menu.Portal>
													<Menu.Positioner data-testid="submenu">
														<Menu.Popup>
															<Menu.Item data-testid="submenu-item">Nested</Menu.Item>
														</Menu.Popup>
													</Menu.Positioner>
												</Menu.Portal>
											</Menu.SubmenuRoot>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</TwoTriggerMenu>
						`,
						{ props: { mode } },
					);

					const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
					const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

					await user.click(trigger1);
					await screen.findByTestId('menu');
					// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
					await waitFor(() => {
						expect(screen.getByRole('menu')).toHaveFocus();
					});

					await user.keyboard('[ArrowDown]');
					await user.keyboard('[ArrowDown]');

					const submenuTrigger = await screen.findByTestId('submenu-trigger');
					await waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await user.keyboard('[ArrowRight]');

					const submenuItem = await screen.findByTestId('submenu-item');
					await waitFor(() => {
						expect(submenuItem).toHaveFocus();
					});

					await user.keyboard('[ArrowLeft]');
					await waitFor(() => {
						expect(screen.queryByTestId('submenu')).toBe(null);
					});
					expect(submenuTrigger).toHaveFocus();

					await user.keyboard('[Escape]');
					await waitFor(() => {
						expect(screen.queryByTestId('menu')).toBe(null);
					});

					await user.click(trigger2);
					await screen.findByTestId('menu');
				});

				it('opens a submenu on click when hover is disabled', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TwoTriggerMenu from './fixtures/TwoTriggerMenu.svelte';
								let { mode } = $props();
							</script>
							<TwoTriggerMenu {mode}>
								<Menu.Portal>
									<Menu.Positioner data-testid="menu">
										<Menu.Popup>
											<Menu.Item>Standalone</Menu.Item>
											<Menu.SubmenuRoot>
												<Menu.SubmenuTrigger data-testid="submenu-trigger" openOnHover={false}>
													More
												</Menu.SubmenuTrigger>
												<Menu.Portal>
													<Menu.Positioner data-testid="submenu">
														<Menu.Popup>
															<Menu.Item data-testid="submenu-item">Nested</Menu.Item>
														</Menu.Popup>
													</Menu.Positioner>
												</Menu.Portal>
											</Menu.SubmenuRoot>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</TwoTriggerMenu>
						`,
						{ props: { mode } },
					);

					const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
					const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });

					await user.click(trigger1);
					await screen.findByTestId('menu');
					expect(screen.queryByTestId('submenu')).toBe(null);

					const submenuTrigger = screen.getByTestId('submenu-trigger');
					await user.click(submenuTrigger);

					const submenuItem = await screen.findByTestId('submenu-item');
					expect(submenuItem.textContent).toBe('Nested');

					await user.click(submenuItem);
					await waitFor(() => {
						expect(screen.queryByTestId('menu')).toBe(null);
					});

					await user.click(trigger2);
					await screen.findByTestId('menu');
					expect(screen.queryByTestId('submenu')).toBe(null);
				});

				it('closes every level when clicking outside the deepest submenu', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TwoTriggerMenu from './fixtures/TwoTriggerMenu.svelte';
								let { mode } = $props();
							</script>
							<div>
								<TwoTriggerMenu {mode}>
									<Menu.Portal>
										<Menu.Positioner data-testid="level-1">
											<Menu.Popup>
												<Menu.Item>Item 1</Menu.Item>
												<Menu.SubmenuRoot>
													<Menu.SubmenuTrigger data-testid="submenu-trigger-1">Level 2</Menu.SubmenuTrigger>
													<Menu.Portal>
														<Menu.Positioner data-testid="level-2">
															<Menu.Popup>
																<Menu.Item>Item 2</Menu.Item>
																<Menu.SubmenuRoot>
																	<Menu.SubmenuTrigger data-testid="submenu-trigger-2">
																		Level 3
																	</Menu.SubmenuTrigger>
																	<Menu.Portal>
																		<Menu.Positioner data-testid="level-3">
																			<Menu.Popup>
																				<Menu.Item>Deep Item</Menu.Item>
																			</Menu.Popup>
																		</Menu.Positioner>
																	</Menu.Portal>
																</Menu.SubmenuRoot>
															</Menu.Popup>
														</Menu.Positioner>
													</Menu.Portal>
												</Menu.SubmenuRoot>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</TwoTriggerMenu>
								<button data-testid="outside">Outside</button>
							</div>
						`,
						{ props: { mode } },
					);

					const trigger = screen.getByRole('button', { name: 'Trigger 1' });
					await user.click(trigger);
					await screen.findByTestId('level-1');
					// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
					await waitFor(() => {
						expect(screen.getByRole('menu')).toHaveFocus();
					});

					await user.keyboard('[ArrowDown]');
					await user.keyboard('[ArrowDown]');

					const submenuTrigger1 = await screen.findByTestId('submenu-trigger-1');
					await waitFor(() => {
						expect(submenuTrigger1).toHaveFocus();
					});

					await user.keyboard('[ArrowRight]');
					await screen.findByTestId('level-2');
					await waitFor(() => {
						expect(screen.getByRole('menuitem', { name: 'Item 2' })).toHaveFocus();
					});

					await user.keyboard('[ArrowDown]');
					const submenuTrigger2 = await screen.findByTestId('submenu-trigger-2');
					await waitFor(() => {
						expect(submenuTrigger2).toHaveFocus();
					});

					await user.keyboard('[ArrowRight]');
					await screen.findByTestId('level-3');

					await user.click(screen.getByTestId('outside'));
					await waitFor(() => {
						expect(screen.queryByTestId('level-1')).toBe(null);
					});
					expect(screen.queryByTestId('level-2')).toBe(null);
					expect(screen.queryByTestId('level-3')).toBe(null);
				});

				it('selects nested items with click, drag, release', async () => {
					ignoreActWarnings();
					const clickSpy = vi.fn();
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TwoTriggerMenu from './fixtures/TwoTriggerMenu.svelte';
								let { mode, clickSpy } = $props();
							</script>
							<TwoTriggerMenu {mode}>
								<Menu.Portal>
									<Menu.Positioner data-testid="menu">
										<Menu.Popup>
											<Menu.Item>Item 1</Menu.Item>
											<Menu.SubmenuRoot>
												<Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
												<Menu.Portal>
													<Menu.Positioner data-testid="submenu">
														<Menu.Popup>
															<Menu.Item data-testid="submenu-item" onclick={clickSpy}>
																Nested Action
															</Menu.Item>
														</Menu.Popup>
													</Menu.Positioner>
												</Menu.Portal>
											</Menu.SubmenuRoot>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</TwoTriggerMenu>
						`,
						{ props: { mode, clickSpy } },
					);

					const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
					fireEvent.mouseDown(trigger1);

					await screen.findByTestId('menu');

					const submenuTrigger = await screen.findByTestId('submenu-trigger');
					await user.hover(submenuTrigger);
					await screen.findByTestId('submenu');

					// Wait 200ms to enable mouseup on menu items
					await wait(200);

					const submenuItem = await screen.findByTestId('submenu-item');
					fireEvent.mouseUp(submenuItem);

					await waitFor(() => {
						expect(screen.queryByTestId('menu')).toBe(null);
					});
					expect(clickSpy.mock.calls.length).toBe(1);

					const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
					await user.click(trigger2);
					await screen.findByTestId('menu');
				});
			},
		);
	});
});
