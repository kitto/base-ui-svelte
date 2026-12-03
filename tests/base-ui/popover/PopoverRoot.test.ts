// Ported from mui/base-ui packages/react/src/popover/root/PopoverRoot.test.tsx @ v1.9.0
//
// The React fixture components are ./fixtures/{ContainedTrigger,DetachedTrigger,
// MultipleDetachedTriggers}Popover.svelte. A JSX node in a prop bag (`children`, `afterTrigger`)
// becomes a snippet declared in the test's template. React state in a local `App` becomes `$state`
// in the template, and a captured state setter becomes a `controls` object the template fills in.
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import { OPEN_DELAY } from '../../../src/base/react/popover/utils/constants.js';
import { PATIENT_CLICK_THRESHOLD } from '../../../src/base/react/internals/constants.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';
import {
	act,
	createRenderer,
	fireEvent,
	flushMicrotasks,
	ignoreActWarnings,
	isJSDOM,
	isScrollLocked,
	popupConformanceTests,
	screen,
	svelte,
	wait,
	waitFor,
} from '../../utils/index.js';
import ContainedTriggerPopover from './fixtures/ContainedTriggerPopover.svelte';
import DetachedTriggerPopover from './fixtures/DetachedTriggerPopover.svelte';
import MultipleDetachedTriggersPopover from './fixtures/MultipleDetachedTriggersPopover.svelte';
import KeyedRootPopover from './fixtures/KeyedRootPopover.svelte';
import type { PopoverRootActions } from '../../../src/popover/index.js';

describe('<Popover.Root />', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render, clock } = createRenderer();

	popupConformanceTests({
		createComponent: svelte`
			<script lang="ts">let { root, trigger, portal, popup } = $props();</script>
			<Popover.Root {...root}>
				<Popover.Trigger {...trigger}>Open menu</Popover.Trigger>
				<Popover.Portal {...portal}>
					<Popover.Positioner>
						<Popover.Popup {...popup}>Content</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
		render,
		triggerMouseAction: 'click',
		expectedPopupRole: 'dialog',
	});

	describe.for([
		{ name: 'contained triggers', Component: ContainedTriggerPopover },
		{ name: 'detached triggers', Component: DetachedTriggerPopover },
		{ name: 'multiple detached triggers', Component: MultipleDetachedTriggersPopover },
	])('when using $name', ({ name, Component: TestPopover }) => {
		it('should render the children', async () => {
			await render(TestPopover);

			expect(screen.getByText('Toggle')).not.toBe(null);
		});

		describe('uncontrolled open', () => {
			it('should close when the anchor is clicked twice', async () => {
				await render(TestPopover);

				const anchor = screen.getByRole('button', { name: 'Toggle' });

				fireEvent.click(anchor);

				await flushMicrotasks();

				expect(screen.getByText('Content')).not.toBe(null);

				fireEvent.click(anchor);

				expect(screen.queryByText('Content')).toBe(null);
			});

			it('rewires dismiss interactions after closing and reopening', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<Popover.Close>Close</Popover.Close>{/snippet}
						<TestPopover rootProps={{ modal: false }} popupProps={{ children }} />
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByTestId('trigger');

				await user.click(trigger);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});

				await user.click(trigger);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				fireEvent.click(document.body);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
			});
		});

		describe('controlled open', () => {
			it('should call onChange when the open state changes', async () => {
				const handleChange = vi.fn();

				await render(
					svelte`
						<script lang="ts">
							let { TestPopover, handleChange } = $props();
							let open = $state(false);
						</script>
						<TestPopover
							rootProps={{
								open,
								onOpenChange: (nextOpen: boolean) => {
									handleChange(open);
									open = nextOpen;
								},
							}}
						/>
					`,
					{ props: { TestPopover, handleChange } },
				);

				expect(screen.queryByText('Content')).toBe(null);

				const anchor = screen.getByRole('button', { name: 'Toggle' });

				fireEvent.click(anchor);

				await flushMicrotasks();

				expect(screen.getByText('Content')).not.toBe(null);

				fireEvent.click(anchor);

				expect(screen.queryByText('Content')).toBe(null);
				expect(handleChange.mock.calls.length).toBe(2);
				expect(handleChange.mock.calls[0][0]).toBe(false);
				expect(handleChange.mock.calls[1][0]).toBe(true);
			});

			it('unmounts on a normal close after preventUnmountOnClose and external reopen', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover } = $props();
							let open = $state(false);
							let preventNextUnmount = true;
						</script>
						<button type="button" onclick={() => (open = true)}>Open externally</button>
						<TestPopover
							rootProps={{
								open,
								onOpenChange(nextOpen: boolean, details: any) {
									if (!nextOpen && preventNextUnmount) {
										preventNextUnmount = false;
										details.preventUnmountOnClose();
									}

									open = nextOpen;
								},
							}}
						/>
					`,
					{ props: { TestPopover } },
				);
				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).toHaveAttribute('data-popup-open');
				});
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).not.toHaveAttribute('data-popup-open');
				});
				expect(screen.queryByText('Content')).not.toBe(null);

				await user.click(screen.getByRole('button', { name: 'Open externally' }));
				await waitFor(() => {
					expect(trigger).toHaveAttribute('data-popup-open');
				});

				await user.click(trigger);
				await waitFor(() => {
					expect(screen.queryByText('Content')).toBe(null);
				});
			});

			it('does not close after hovering out of a popup opened externally', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover } = $props();
							let open = $state(false);
						</script>
						<button type="button" onclick={() => (open = true)}>Show</button>
						<TestPopover
							rootProps={{ open, onOpenChange: (next: boolean) => (open = next) }}
							triggerProps={{ openOnHover: true, delay: 0 }}
						/>
					`,
					{ props: { TestPopover } },
				);

				await user.click(screen.getByRole('button', { name: 'Show' }));

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const positioner = screen.getByTestId('positioner');

				fireEvent.mouseEnter(positioner);
				fireEvent.mouseLeave(positioner);

				expect(screen.queryByRole('dialog')).not.toBe(null);
			});

			it('closes after hovering out of a popup opened by its trigger', async () => {
				await render(
					svelte`
						<script lang="ts">
							let { TestPopover } = $props();
							let open = $state(false);
						</script>
						<TestPopover
							rootProps={{ open, onOpenChange: (next: boolean) => (open = next) }}
							triggerProps={{ openOnHover: true, delay: 0 }}
						/>
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				fireEvent.mouseEnter(trigger);
				fireEvent.mouseMove(trigger);

				expect(screen.queryByRole('dialog')).not.toBe(null);

				const positioner = screen.getByTestId('positioner');

				fireEvent.mouseEnter(positioner);
				fireEvent.mouseLeave(positioner);

				expect(screen.queryByRole('dialog')).toBe(null);
			});

			it('cleans up the safe polygon handler after a hover-opened popup becomes click-sticky', async () => {
				const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
				const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

				try {
					await render(TestPopover, {
						props: {
							rootProps: { modal: false },
							triggerProps: { openOnHover: true, delay: 0, closeDelay: 0 },
						},
					});

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger);

					expect(screen.queryByRole('dialog')).not.toBe(null);

					const positioner = screen.getByTestId('positioner');

					fireEvent.mouseLeave(trigger, { relatedTarget: positioner });
					fireEvent.mouseEnter(positioner);

					let documentMouseMoveHandler: EventListenerOrEventListenerObject | undefined;
					for (let i = addEventListenerSpy.mock.calls.length - 1; i >= 0; i -= 1) {
						const [eventName, listener] = addEventListenerSpy.mock.calls[i];
						if (eventName === 'mousemove') {
							documentMouseMoveHandler = listener;
							break;
						}
					}

					expect(documentMouseMoveHandler).toEqual(expect.any(Function));

					fireEvent.click(trigger);
					await flushMicrotasks();

					fireEvent.mouseLeave(positioner);

					expect(screen.queryByRole('dialog')).not.toBe(null);
					expect(removeEventListenerSpy).toHaveBeenCalledWith(
						'mousemove',
						documentMouseMoveHandler,
					);
				} finally {
					addEventListenerSpy.mockRestore();
					removeEventListenerSpy.mockRestore();
				}
			});
		});

		describe('nested menu interactions', () => {
			function ignoreVitestNullErrors() {
				vi.spyOn(console, 'error').mockImplementation((...args) => {
					if (args[0] === 'null') {
						// a bug in vitest prints specific browser errors as "null"
						// See https://github.com/vitest-dev/vitest/issues/9285
						// TODO(@mui/base): debug why this test triggers "ResizeObserver loop completed with undelivered notifications"
						// It seems related to @testing-library/user-event. Native vitest `userEvent` does not trigger it.
						return;
					}
					console.error(...args);
				});
			}

			it('keeps the popover open when a nested menu opens via Enter using a shared container', async () => {
				ignoreVitestNullErrors();

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover } = $props();
							let dialogNode = $state<HTMLDialogElement | null>(null);
						</script>
						{#snippet children()}
							<Menu.Root>
								<Menu.Trigger>Open nested</Menu.Trigger>
								<Menu.Portal container={dialogNode ?? undefined}>
									<Menu.Positioner>
										<Menu.Popup data-testid="menu-popup">Nested Menu</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						{/snippet}
						<dialog open bind:this={dialogNode}>
							<TestPopover
								portalProps={{ container: dialogNode ?? undefined }}
								popupProps={{ children }}
							/>
						</dialog>
					`,
					{ props: { TestPopover } },
				);

				const popoverTrigger = screen.getByRole('button', { name: 'Toggle' });

				await act(async () => {
					popoverTrigger.focus();
				});

				await user.keyboard('{Enter}');
				await screen.findByTestId('popover-popup');

				const nestedTrigger = await screen.findByRole('button', { name: 'Open nested' });

				await act(async () => {
					nestedTrigger.focus();
				});

				await user.keyboard('{Enter}');
				await screen.findByTestId('menu-popup');

				expect(screen.getByTestId('popover-popup')).not.toBe(null);
			});

			it('keeps the popover open when a nested menu opens via pointer using a shared container', async () => {
				ignoreVitestNullErrors();

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover } = $props();
							let dialogNode = $state<HTMLDialogElement | null>(null);
						</script>
						{#snippet children()}
							<Menu.Root>
								<Menu.Trigger>Open nested</Menu.Trigger>
								<Menu.Portal container={dialogNode ?? undefined}>
									<Menu.Positioner>
										<Menu.Popup data-testid="menu-popup">
											<Menu.Item closeOnClick={false}>Item</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						{/snippet}
						<dialog open bind:this={dialogNode}>
							<TestPopover
								portalProps={{ container: dialogNode ?? undefined }}
								popupProps={{ children }}
							/>
						</dialog>
					`,
					{ props: { TestPopover } },
				);

				const popoverTrigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(popoverTrigger);
				await screen.findByTestId('popover-popup');

				const nestedTrigger = await screen.findByRole('button', { name: 'Open nested' });
				await user.click(nestedTrigger);
				await screen.findByTestId('menu-popup');

				const item = await screen.findByText('Item');
				await user.click(item);

				await waitFor(() => {
					expect(screen.getByTestId('popover-popup')).not.toBe(null);
				});
			});
		});

		describe('prop: defaultOpen', () => {
			it('remains uncontrolled, so a trigger click closes it', async () => {
				const { user } = await render(TestPopover, { props: { rootProps: { defaultOpen: true } } });

				expect(screen.getByText('Content')).not.toBe(null);

				await user.click(screen.getByTestId('trigger'));

				await waitFor(() => {
					expect(screen.queryByText('Content')).toBe(null);
				});
			});

			it('does not close after hovering out of a popup opened without trigger hover', async () => {
				await render(TestPopover, {
					props: { rootProps: { defaultOpen: true }, triggerProps: { openOnHover: true } },
				});

				expect(screen.getByText('Content')).not.toBe(null);

				const positioner = screen.getByTestId('positioner');

				fireEvent.mouseEnter(positioner);
				fireEvent.mouseLeave(positioner);

				expect(screen.getByText('Content')).not.toBe(null);
			});
		});

		describe('prop: delay', () => {
			clock.withFakeTimers();

			it('should open after delay with rest type by default', async () => {
				await render(TestPopover, { props: { triggerProps: { openOnHover: true, delay: 100 } } });

				const anchor = screen.getByRole('button', { name: 'Toggle' });

				fireEvent.mouseEnter(anchor);
				fireEvent.mouseMove(anchor);

				await flushMicrotasks();

				expect(screen.queryByText('Content')).toBe(null);

				await clock.tick(100);

				await flushMicrotasks();

				expect(screen.getByText('Content')).not.toBe(null);
			});
		});

		describe('prop: closeDelay', () => {
			clock.withFakeTimers();

			it('should close after delay', async () => {
				await render(TestPopover, {
					props: { triggerProps: { openOnHover: true, closeDelay: 100 } },
				});

				const anchor = screen.getByRole('button', { name: 'Toggle' });

				fireEvent.mouseEnter(anchor);
				fireEvent.mouseMove(anchor);

				await clock.tick(OPEN_DELAY);

				await flushMicrotasks();

				expect(screen.getByText('Content')).not.toBe(null);

				fireEvent.mouseLeave(anchor);

				await clock.tick(50);

				expect(screen.getByText('Content')).not.toBe(null);

				await clock.tick(50);

				expect(screen.queryByText('Content')).toBe(null);
			});
		});

		describe('hover close transitions', () => {
			it.skipIf(isJSDOM)(
				'reopens immediately when re-hovering the trigger during a hover close transition',
				async () => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

					// Long enough that a slow run can't finish the close before the re-enter.
					const closeTransitionMs = 10_000;
					const style = `
						@keyframes popover-reopen-during-close {
							from {
								opacity: 1;
							}
							to {
								opacity: 0.01;
							}
						}

						.animation-test-indicator[data-ending-style] {
							animation: popover-reopen-during-close ${closeTransitionMs}ms linear forwards;
						}
					`;

					// Popover.Trigger uses `delay` as `restMs`, so this remains a
					// rest-only hover reopen case with no fallback open delay.
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover, style } = $props();</script>
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							{@html '<style>' + style + '</style>'}
							<TestPopover
								portalProps={{ keepMounted: true }}
								triggerProps={{ openOnHover: true, delay: 1 }}
								popupProps={{ class: 'animation-test-indicator' }}
							/>
						`,
						{ props: { TestPopover, style } },
					);

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					await user.hover(trigger);
					await waitFor(() => {
						expect(screen.getByTestId('popover-popup')).toHaveAttribute('data-open');
					});

					await user.unhover(trigger);
					await waitFor(() => {
						expect(screen.getByTestId('popover-popup')).toHaveAttribute('data-ending-style');
					});

					// Re-enter without a follow-up mousemove so this only passes if the
					// close-transition fast path runs from `onMouseEnter`.
					fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
					fireEvent.mouseEnter(trigger);

					await waitFor(() => {
						expect(screen.getByTestId('popover-popup')).toHaveAttribute('data-open');
					});
					expect(screen.getByTestId('popover-popup')).not.toHaveAttribute('data-closed');
				},
			);
		});

		describe('BaseUIChangeEventDetails', () => {
			it('onOpenChange cancel() prevents closing from a close press without changing the trigger', async () => {
				const recorded: { closePressTriggerId?: string | undefined } = {};

				await render(
					svelte`
						<script lang="ts">let { TestPopover, onOpenChange } = $props();</script>
						{#snippet children()}
							<Popover.Close data-testid="close" id="close-button">Close</Popover.Close>
						{/snippet}
						<TestPopover
							triggerProps={{ id: 'trigger-1' }}
							rootProps={{ onOpenChange }}
							popupProps={{ children }}
						/>
					`,
					{
						props: {
							TestPopover,
							onOpenChange: (nextOpen: boolean, eventDetails: any) => {
								if (!nextOpen && eventDetails.reason === REASONS.closePress) {
									recorded.closePressTriggerId = eventDetails.trigger?.id;
									eventDetails.cancel();
								}
							},
						},
					},
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				fireEvent.click(trigger);
				await flushMicrotasks();

				fireEvent.click(screen.getByTestId('close'));

				expect(recorded.closePressTriggerId).toBe('trigger-1');
				expect(screen.queryByTestId('close')).not.toBe(null);
			});

			it('unmounts on a later normal close after a preventUnmountOnClose cycle and reopen', async () => {
				let preventNextUnmount = true;
				const { user } = await render(TestPopover, {
					props: {
						rootProps: {
							onOpenChange: (open: boolean, details: any) => {
								if (!open && preventNextUnmount) {
									preventNextUnmount = false;
									details.preventUnmountOnClose();
								}
							},
						},
					},
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).toHaveAttribute('data-popup-open');
				});
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).not.toHaveAttribute('data-popup-open');
				});
				expect(screen.queryByText('Content')).not.toBe(null);

				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).toHaveAttribute('data-popup-open');
				});

				await user.click(trigger);
				await waitFor(() => {
					expect(screen.queryByText('Content')).toBe(null);
				});
			});
		});

		describe('focus management', () => {
			it('focuses the trigger after the popover is closed but not unmounted', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<Popover.Close>Close</Popover.Close>{/snippet}
						<div>
							<input type="text" />
							<TestPopover portalProps={{ keepMounted: true }} popupProps={{ children }} />
							<input type="text" />
						</div>
					`,
					{ props: { TestPopover } },
				);

				const toggle = screen.getByRole('button', { name: 'Toggle' });

				await user.click(toggle);
				await flushMicrotasks();

				const close = screen.getByRole('button', { name: 'Close' });

				await user.click(close);

				await waitFor(
					() => {
						expect(toggle).toHaveFocus();
					},
					{ timeout: 1500 },
				);
			});

			it('restores temporarily disabled focus before focusing a reopened keepMounted popover', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<button data-testid="inside">Inside</button>{/snippet}
						{#snippet afterTrigger()}<input data-testid="after" />{/snippet}
						<div>
							<input />
							<TestPopover
								portalProps={{ keepMounted: true }}
								popupProps={{ children }}
								{afterTrigger}
							/>
						</div>
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);

				const inside = await screen.findByTestId('inside');
				await waitFor(() => {
					expect(inside).toHaveFocus();
				});

				await user.tab();

				expect(screen.getByTestId('after')).toHaveFocus();
				await waitFor(() => {
					expect(screen.getByTestId('popover-popup')).not.toHaveAttribute('data-open');
				});

				await user.click(trigger);

				await waitFor(() => {
					expect(inside).toHaveFocus();
				});
			});

			it('does not move focus to the popover when opened with hover', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<Popover.Close>Close</Popover.Close>{/snippet}
						<TestPopover triggerProps={{ openOnHover: true, delay: 0 }} popupProps={{ children }} />
					`,
					{ props: { TestPopover } },
				);

				const toggle = screen.getByRole('button', { name: 'Toggle' });

				await act(() => toggle.focus());

				await user.hover(toggle);
				await flushMicrotasks();

				const close = screen.getByRole('button', { name: 'Close' });

				expect(close).not.toBe(null);
				expect(close).not.toHaveFocus();
			});

			it('does not change focus when opened with hover and closed', async () => {
				const style = `
					.popup {
						width: 100px;
						height: 100px;
						background-color: red;
						opacity: 1;
						transition: opacity 1ms;
					}

					.popup[data-exiting] {
						opacity: 0;
					}
				`;

				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover, style } = $props();</script>
						<div>
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							{@html '<style>' + style + '</style>'}
							<input type="text" data-testid="first-input" />
							<TestPopover
								triggerProps={{ openOnHover: true, delay: 0, closeDelay: 0 }}
								popupProps={{ class: 'popup', children: null }}
							/>
							<input type="text" data-testid="last-input" />
						</div>
					`,
					{ props: { TestPopover, style } },
				);

				const toggle = screen.getByRole('button', { name: 'Toggle' });
				const firstInput = screen.getByTestId('first-input');
				const lastInput = screen.getByTestId('last-input');

				await act(async () => lastInput.focus());

				await user.hover(toggle);
				await flushMicrotasks();

				await user.hover(firstInput);
				await flushMicrotasks();

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});

				expect(lastInput).toHaveFocus();
			});

			describe('with the popup following immediately the only trigger', () => {
				it('moves focus to the element following the trigger, excluding the popup, when tabbing forward from the open popup', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}<input data-testid="input-inside" />{/snippet}
							{#snippet afterTrigger()}<input data-testid="focus-target" />{/snippet}
							<div>
								<input />
								<TestPopover rootProps={{ defaultOpen: true }} popupProps={{ children }} {afterTrigger} />
								<input />
							</div>
						`,
						{ props: { TestPopover } },
					);

					const inputInside = screen.getByTestId('input-inside');
					await act(async () => inputInside.focus());

					await user.tab();

					expect(screen.getByTestId('focus-target')).toHaveFocus();

					await waitFor(() => {
						expect(screen.queryByTestId('popover-popup')).toBe(null);
					});
				});

				// PENDING(combobox): the snapshot Combobox does not join the popover's floating tree, so it
				// neither closes with its parent nor counts as inside it.
				// oxlint-disable-next-line vitest/no-disabled-tests
				it.skip('closes a nested combobox popup when tabbing out of the popover', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}
								<Combobox.Root items={['a', 'b']}>
									<Combobox.Input data-testid="combobox-input" />
									<Combobox.Portal>
										<Combobox.Positioner>
											<Combobox.Popup>
												<Combobox.List>
													<Combobox.Item value="a">a</Combobox.Item>
													<Combobox.Item value="b">b</Combobox.Item>
												</Combobox.List>
											</Combobox.Popup>
										</Combobox.Positioner>
									</Combobox.Portal>
								</Combobox.Root>
							{/snippet}
							{#snippet afterTrigger()}<input data-testid="focus-target" />{/snippet}
							<div>
								<TestPopover
									rootProps={{ defaultOpen: true }}
									portalProps={{ keepMounted: true }}
									popupProps={{ children }}
									{afterTrigger}
								/>
							</div>
						`,
						{ props: { TestPopover } },
					);

					const comboboxInput = screen.getByTestId('combobox-input');
					await waitFor(() => {
						expect(comboboxInput).toHaveFocus();
					});

					await user.click(comboboxInput);
					await flushMicrotasks();

					expect(screen.getByRole('listbox')).toBeVisible();

					await user.tab();

					expect(screen.getByTestId('focus-target')).toHaveFocus();

					await waitFor(() => {
						expect(screen.getByTestId('popover-popup')).toHaveAttribute('data-closed');
					});

					await waitFor(() => {
						expect(screen.queryByRole('listbox')).toBe(null);
					});
				});

				// PENDING(combobox): the snapshot Combobox does not join the popover's floating tree, so it
				// neither closes with its parent nor counts as inside it.
				// oxlint-disable-next-line vitest/no-disabled-tests
				it.skip('closes a nested combobox popup when tabbing backward to the trigger', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}
								<Combobox.Root items={['a', 'b']}>
									<Combobox.Input data-testid="combobox-input" />
									<Combobox.Portal>
										<Combobox.Positioner>
											<Combobox.Popup>
												<Combobox.List>
													<Combobox.Item value="a">a</Combobox.Item>
													<Combobox.Item value="b">b</Combobox.Item>
												</Combobox.List>
											</Combobox.Popup>
										</Combobox.Positioner>
									</Combobox.Portal>
								</Combobox.Root>
							{/snippet}
							<div>
								<TestPopover
									rootProps={{ defaultOpen: true }}
									portalProps={{ keepMounted: true }}
									popupProps={{ children }}
								/>
							</div>
						`,
						{ props: { TestPopover } },
					);

					const comboboxInput = screen.getByTestId('combobox-input');
					await waitFor(() => {
						expect(comboboxInput).toHaveFocus();
					});

					await user.click(comboboxInput);
					await flushMicrotasks();

					expect(screen.getByRole('listbox')).toBeVisible();

					const trigger = screen.getByTestId('trigger');
					expect(trigger).not.toHaveAttribute('aria-hidden', 'true');

					await user.tab({ shift: true });

					expect(trigger).toHaveFocus();

					await waitFor(() => {
						expect(screen.queryByRole('listbox')).toBe(null);
					});
				});

				it.skipIf(isJSDOM)(
					'moves focus to the trigger when tabbing backward from the open popup then to the popup when tabbing forward',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">let { TestPopover } = $props();</script>
								{#snippet children()}<input data-testid="input-inside" />{/snippet}
								<div>
									<input />
									<TestPopover rootProps={{ defaultOpen: true }} popupProps={{ children }} />
									<input />
								</div>
							`,
							{ props: { TestPopover } },
						);

						const inputInside = screen.getByTestId('input-inside');
						await act(async () => inputInside.focus());

						await wait(50);
						await user.tab({ shift: true });

						await waitFor(() => {
							expect(screen.getByRole('button', { name: 'Toggle' })).toHaveFocus();
						});

						await waitFor(() => {
							expect(screen.queryByTestId('popover-popup')).toBeVisible();
						});

						await wait(50);
						await user.keyboard('{Tab}');
						await waitFor(() => {
							expect(screen.getByTestId('input-inside')).toHaveFocus();
						});
					},
				);
			});

			describe('with focusable elements between the trigger and the popup', () => {
				it('closes and moves focus before the trigger when tabbing backward from the focused trigger', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}<input data-testid="input-inside" />{/snippet}
							<div>
								<input data-testid="before" />
								<TestPopover rootProps={{ defaultOpen: true }} popupProps={{ children }} />
								<input />
							</div>
						`,
						{ props: { TestPopover } },
					);

					const trigger = screen.getByTestId('trigger');
					await act(async () => trigger.focus());

					await user.tab({ shift: true });

					await waitFor(() => {
						expect(screen.getByTestId('before')).toHaveFocus();
					});

					await waitFor(() => {
						expect(screen.queryByTestId('popover-popup')).toBe(null);
					});
				});

				it('moves focus to the element following the trigger when tabbing forward from the open popup', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}<input data-testid="input-inside" />{/snippet}
							{#snippet afterTrigger()}<input data-testid="focus-target" />{/snippet}
							<div>
								<input />
								<TestPopover rootProps={{ defaultOpen: true }} {afterTrigger} popupProps={{ children }} />
								<input />
							</div>
						`,
						{ props: { TestPopover } },
					);

					const inputInside = screen.getByTestId('input-inside');
					await act(async () => inputInside.focus());

					await user.tab();

					await waitFor(() => {
						expect(screen.getByTestId('focus-target')).toHaveFocus();
					});

					await waitFor(() => {
						expect(screen.queryByTestId('popover-popup')).toBe(null);
					});
				});

				it.skipIf(isJSDOM)(
					'moves focus to the trigger when tabbing backward from the open popup then to the popup when tabbing forward',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">let { TestPopover } = $props();</script>
								{#snippet children()}<input data-testid="input-inside" />{/snippet}
								{#snippet afterTrigger()}<input />{/snippet}
								<div>
									<input />
									<TestPopover rootProps={{ defaultOpen: true }} {afterTrigger} popupProps={{ children }} />
									<input />
								</div>
							`,
							{ props: { TestPopover } },
						);

						await waitFor(() => {
							expect(screen.getByTestId('input-inside')).toHaveFocus();
						});

						await user.tab({ shift: true });

						await waitFor(() => {
							expect(screen.getByRole('button', { name: 'Toggle' })).toHaveFocus();
						});

						await waitFor(() => {
							expect(screen.queryByTestId('popover-popup')).toBeVisible();
						});

						await wait(50);
						await user.tab();
						await wait(50);
						await waitFor(() => {
							expect(screen.getByTestId('input-inside')).toHaveFocus();
						});
					},
				);

				it.skipIf(isJSDOM)(
					'moves focus to the element preceding the trigger when tabbing backward from the trigger while open',
					async () => {
						ignoreActWarnings();
						// Native Tab runs a microtask checkpoint between the trigger's blur and the guard's focus.
						const { userEvent: user } = await import('vitest/browser');
						globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

						await render(
							svelte`
								<script lang="ts">let { TestPopover } = $props();</script>
								{#snippet children()}<input data-testid="input-inside" />{/snippet}
								{#snippet afterTrigger()}<input />{/snippet}
								<div>
									<input data-testid="focus-target" />
									<TestPopover rootProps={{ defaultOpen: true }} {afterTrigger} popupProps={{ children }} />
									<input />
								</div>
							`,
							{ props: { TestPopover } },
						);

						await waitFor(() => {
							expect(screen.getByTestId('input-inside')).toHaveFocus();
						});

						await user.tab({ shift: true });
						await waitFor(() => {
							expect(screen.getByRole('button', { name: 'Toggle' })).toHaveFocus();
						});

						await user.tab({ shift: true });

						await waitFor(() => {
							expect(screen.getByTestId('focus-target')).toHaveFocus();
						});
						await waitFor(() => {
							expect(screen.queryByTestId('popover-popup')).toBe(null);
						});
					},
				);
			});

			describe('with the popup preceding immediately the only trigger', () => {
				it('moves focus to the element following the trigger, excluding the popup, when tabbing forward from the open popup', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}<input data-testid="input-inside" />{/snippet}
							{#snippet afterTrigger()}<input data-testid="focus-target" />{/snippet}
							<div>
								<input />
								<TestPopover
									rootProps={{ defaultOpen: true }}
									triggerPlacement="after-content"
									popupProps={{ children }}
									{afterTrigger}
								/>
								<input />
							</div>
						`,
						{ props: { TestPopover } },
					);

					const inputInside = screen.getByTestId('input-inside');
					await act(async () => inputInside.focus());

					await user.tab();

					expect(screen.getByTestId('focus-target')).toHaveFocus();

					await waitFor(() => {
						expect(screen.queryByTestId('popover-popup')).toBe(null);
					});
				});

				it.skipIf(isJSDOM)(
					'moves focus to the trigger when tabbing backward from the open popup then to the popup when tabbing forward',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">let { TestPopover } = $props();</script>
								{#snippet children()}<input data-testid="input-inside" />{/snippet}
								<div>
									<input />
									<TestPopover
										rootProps={{ defaultOpen: true }}
										triggerPlacement="after-content"
										popupProps={{ children }}
									/>
									<input />
								</div>
							`,
							{ props: { TestPopover } },
						);

						const inputInside = screen.getByTestId('input-inside');
						await act(async () => inputInside.focus());

						await wait(50);
						await user.tab({ shift: true });

						await waitFor(() => {
							expect(screen.getByRole('button', { name: 'Toggle' })).toHaveFocus();
						});

						await waitFor(() => {
							expect(screen.queryByTestId('popover-popup')).toBeVisible();
						});

						await wait(50);
						await user.keyboard('{Tab}');

						await waitFor(() => {
							expect(screen.getByTestId('input-inside')).toHaveFocus();
						});
					},
				);
			});
		});

		describe('outside press event with backdrops', () => {
			it('uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown', async () => {
				const handleOpenChange = vi.fn();

				await render(
					svelte`
						<script lang="ts">let { TestPopover, handleOpenChange } = $props();</script>
						{#snippet children()}<Popover.Backdrop data-testid="backdrop" />{/snippet}
						<TestPopover
							rootProps={{ defaultOpen: true, onOpenChange: handleOpenChange }}
							portalProps={{ children }}
						/>
					`,
					{ props: { TestPopover, handleOpenChange } },
				);

				const backdrop = screen.getByTestId('backdrop');

				fireEvent.mouseDown(backdrop);
				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(handleOpenChange.mock.calls.length).toBe(0);

				fireEvent.click(backdrop);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(handleOpenChange.mock.calls.length).toBe(1);
			});

			it('uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown', async () => {
				const handleOpenChange = vi.fn();

				await render(TestPopover, {
					props: { rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true } },
				});

				const internalBackdrop = document.querySelector('[role="presentation"]') as HTMLElement;

				fireEvent.mouseDown(internalBackdrop);
				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(handleOpenChange.mock.calls.length).toBe(0);

				fireEvent.click(internalBackdrop);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(handleOpenChange.mock.calls.length).toBe(1);
			});

			it('closing via outside press: works when clicking another element inside the same shadow root', async () => {
				const handleOpenChange = vi.fn();

				const host = document.body.appendChild(document.createElement('div'));
				const shadowRoot = host.attachShadow({ mode: 'open' });
				const container = document.createElement('div');
				shadowRoot.appendChild(container);

				try {
					await render(
						svelte`
							<script lang="ts">let { TestPopover, handleOpenChange, shadowRoot } = $props();</script>
							<button data-testid="outside">Outside</button>
							<TestPopover
								rootProps={{ defaultOpen: true, onOpenChange: handleOpenChange }}
								portalProps={{ container: shadowRoot }}
							/>
						`,
						{ props: { TestPopover, handleOpenChange, shadowRoot }, container },
					);

					const outsideButton = shadowRoot.querySelector('[data-testid="outside"]') as HTMLElement;

					fireEvent.click(outsideButton);

					await waitFor(() => {
						expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
					});

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
					expect(handleOpenChange.mock.calls[0][1].trigger).toBe(undefined);
				} finally {
					await act(async () => {
						host.remove();
					});
				}
			});

			it('closing via outside press: works when clicking outside the shadow root', async () => {
				const handleOpenChange = vi.fn();

				const host = document.body.appendChild(document.createElement('div'));
				const shadowRoot = host.attachShadow({ mode: 'open' });
				const container = document.createElement('div');
				shadowRoot.appendChild(container);

				try {
					await render(TestPopover, {
						props: {
							rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
							portalProps: { container: shadowRoot },
						},
						container,
					});

					fireEvent.click(document.body);

					await waitFor(() => {
						expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
					});

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.outsidePress);
					expect(handleOpenChange.mock.calls[0][1].trigger).toBe(undefined);
				} finally {
					await act(async () => {
						host.remove();
					});
				}
			});
		});

		describe('non-modal focus transitions', () => {
			it('closes as soon as focus leaves the popup on pointer down outside', async () => {
				await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<button data-testid="inside">Inside</button>{/snippet}
						<TestPopover rootProps={{ defaultOpen: true }} popupProps={{ children }} />
						<button data-testid="outside">Outside</button>
					`,
					{ props: { TestPopover } },
				);

				const inside = screen.getByTestId('inside');
				await act(async () => {
					inside.focus();
				});

				const outside = screen.getByTestId('outside');

				fireEvent.pointerDown(outside);
				await act(async () => {
					outside.focus();
				});
				fireEvent.focusOut(inside, { relatedTarget: outside });

				await flushMicrotasks();

				expect(screen.queryByRole('dialog')).toBe(null);
			});

			it.skipIf(isJSDOM)(
				'moves focus to the next element when tabbing out of a nested menu inside the popover',
				async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}
								<button type="button" data-testid="before">Before</button>
								<Menu.Root>
									<Menu.Trigger>Menu</Menu.Trigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Item>Item</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
								<button type="button" data-testid="after">After</button>
							{/snippet}
							<div>
								<TestPopover
									rootProps={{ defaultOpen: true }}
									portalProps={{ keepMounted: true }}
									popupProps={{ children }}
								/>
							</div>
						`,
						{ props: { TestPopover } },
					);

					await user.click(screen.getByRole('button', { name: 'Menu' }));

					const menu = await screen.findByRole('menu');
					await waitFor(() => {
						expect(menu).toHaveFocus();
					});

					await user.tab();

					expect(screen.getByTestId('after')).toHaveFocus();
					expect(screen.queryByRole('menu')).toBe(null);
					expect(screen.getByTestId('popover-popup')).toBeVisible();
				},
			);

			describe.skipIf(isJSDOM)('during the exit animation', () => {
				beforeEach(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
				});

				it('moves focus to the element following the trigger when tabbing forward from the trigger', async () => {
					const style = `
						.popup {
							transition: opacity 500ms;
						}

						.popup[data-ending-style] {
							opacity: 0;
						}
					`;

					const { user } = await render(
						svelte`
							<script lang="ts">let { TestPopover, style } = $props();</script>
							{#snippet children()}<input data-testid="input-inside" />{/snippet}
							{#snippet afterTrigger()}<input data-testid="focus-target" />{/snippet}
							<div>
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								{@html '<style>' + style + '</style>'}
								<TestPopover {afterTrigger} popupProps={{ class: 'popup', children }} />
							</div>
						`,
						{ props: { TestPopover, style } },
					);

					const trigger = screen.getByTestId('trigger');
					await user.click(trigger);
					await screen.findByTestId('popover-popup');
					await user.click(trigger);

					expect(screen.getByTestId('popover-popup')).toHaveAttribute('data-ending-style');
					expect(trigger).toHaveFocus();

					await user.tab();

					expect(screen.getByTestId('focus-target')).toHaveFocus();
					await waitFor(() => {
						expect(screen.queryByTestId('popover-popup')).toBe(null);
					});
					expect(screen.getByTestId('focus-target')).toHaveFocus();
				});
			});

			// The multiple-triggers variant has a second tabbable trigger.
			const multiTrigger = name === 'multiple detached triggers';
			describe.skipIf(isJSDOM || multiTrigger)('with no other tabbable element on the page', () => {
				// Records every focus guard that receives focus, so a test can tell "each guard handed
				// focus over once" from "the guards bounced focus back and forth".
				function trackFocusedGuards() {
					const focusedGuards: Element[] = [];
					function handleFocusIn(event: FocusEvent) {
						const target = event.target as Element;
						if (target.hasAttribute('data-base-ui-focus-guard')) {
							focusedGuards.push(target);
						}
					}
					document.addEventListener('focusin', handleFocusIn);
					return {
						focusedGuards,
						stop: () => document.removeEventListener('focusin', handleFocusIn),
					};
				}

				beforeEach(() => {
					// With animations enabled the popup stays mounted for a microtask after it closes.
					// Trigger guards that outlived `open` used to bounce focus between each other then.
					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
				});

				it('does not loop focus between guards when tabbing out of the popup', async () => {
					const { user } = await render(TestPopover);

					await user.click(screen.getByTestId('trigger'));
					const popup = await screen.findByRole('dialog');
					await waitFor(() => {
						expect(popup).toHaveFocus();
					});

					const { focusedGuards, stop } = trackFocusedGuards();
					try {
						await user.tab();
					} finally {
						stop();
					}

					await waitFor(() => {
						expect(screen.queryByRole('dialog')).toBe(null);
					});
					expect(new Set(focusedGuards).size).toBe(focusedGuards.length);
					expect(screen.getByTestId('trigger')).toHaveFocus();
				});

				it('does not loop focus between guards when shift-tabbing out of the trigger', async () => {
					const { user } = await render(TestPopover);

					const trigger = screen.getByTestId('trigger');
					await user.click(trigger);
					const popup = await screen.findByRole('dialog');
					await waitFor(() => {
						expect(popup).toHaveFocus();
					});
					await act(async () => {
						trigger.focus();
					});

					const { focusedGuards, stop } = trackFocusedGuards();
					try {
						await user.keyboard('{Shift>}{Tab}{/Shift}');
					} finally {
						stop();
					}

					await waitFor(() => {
						expect(screen.queryByRole('dialog')).toBe(null);
					});
					expect(new Set(focusedGuards).size).toBe(focusedGuards.length);
					expect(screen.getByTestId('trigger')).toHaveFocus();
				});
			});
		});

		describe.skipIf(isJSDOM)('pointerdown removal', () => {
			it('moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover } = $props();
							let showButton = $state(true);
						</script>
						{#snippet children()}
							{#if showButton}
								<button data-testid="remove" onpointerdown={() => (showButton = false)}>
									Remove on pointer down
								</button>
							{/if}
						{/snippet}
						<TestPopover
							rootProps={{ defaultOpen: true, modal: 'trap-focus' }}
							popupProps={{ children }}
						/>
					`,
					{ props: { TestPopover } },
				);

				const removeButton = screen.getByTestId('remove');
				await waitFor(() => {
					expect(removeButton).toHaveFocus();
				});
				fireEvent.pointerDown(removeButton);

				const popup = screen.getByTestId('popover-popup');
				await waitFor(() => {
					expect(popup).toHaveFocus();
				});

				await user.click(document.body);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
			});
		});

		describe('prop: actionsRef', () => {
			it('unmounts the popover when the `unmount` method is called', async () => {
				const actionsRef = {
					current: {
						unmount: vi.fn(),
						close: vi.fn(),
					},
				};

				const { user } = await render(TestPopover, {
					props: {
						rootProps: {
							actionsRef,
							onOpenChange: (open: boolean, details: any) => {
								details.preventUnmountOnClose();
							},
						},
					},
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await act(async () => actionsRef.current.unmount());

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
			});

			it('does not repeat closing completion when `unmount` is called after the automatic unmount', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();

				const { user } = await render(TestPopover, {
					props: { rootProps: { actionsRef, onOpenChangeComplete } },
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(trigger);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await user.click(trigger);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

				await act(async () => actionsRef.current!.unmount());
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
			});

			it('keeps the opt-out when a controlled close is applied in a transition', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();

				// PORT: Base UI applies the close in `React.startTransition`. Svelte has no transitions,
				// so the state update is applied directly.
				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover, actionsRef, onOpenChangeComplete } = $props();
							let open = $state(true);
						</script>
						<TestPopover
							rootProps={{
								open,
								actionsRef,
								onOpenChangeComplete,
								onOpenChange: (nextOpen: boolean, details: any) => {
									if (!nextOpen) {
										details.preventUnmountOnClose();
									}
									open = nextOpen;
								},
							}}
						/>
					`,
					{ props: { TestPopover, actionsRef, onOpenChangeComplete } },
				);
				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).toHaveAttribute('aria-expanded', 'false');
				});
				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

				await act(async () => actionsRef.current!.unmount());
				expect(screen.queryByRole('dialog')).toBe(null);
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
			});

			it('ignores `unmount` while the popup is open', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();
				await render(TestPopover, {
					props: { rootProps: { defaultOpen: true, actionsRef, onOpenChangeComplete } },
				});
				const popup = screen.getByRole('dialog');

				await act(async () => actionsRef.current!.unmount());

				expect(screen.getByRole('dialog')).toBe(popup);
				expect(popup).not.toHaveAttribute('data-starting-style');
				expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			});

			it('unmounts when `close` and `unmount` are called in one batch', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();
				await render(TestPopover, {
					props: {
						rootProps: {
							defaultOpen: true,
							actionsRef,
							onOpenChangeComplete,
							onOpenChange: (open: boolean, details: any) => {
								if (!open) {
									details.preventUnmountOnClose();
								}
							},
						},
					},
				});

				await act(async () => {
					actionsRef.current!.close();
					actionsRef.current!.unmount();
				});

				expect(screen.queryByRole('dialog')).toBe(null);
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
			});

			it('still unmounts on a later close after `unmount` was called while open', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();
				const { user } = await render(TestPopover, {
					props: { rootProps: { defaultOpen: true, actionsRef, onOpenChangeComplete } },
				});

				await act(async () => actionsRef.current!.unmount());
				expect(screen.queryByRole('dialog')).not.toBe(null);

				await user.click(screen.getByRole('button', { name: 'Toggle' }));
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
			});

			it('still unmounts on a later close after `unmount` and a reopen in one batch', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();
				const flags = { reopenOnComplete: true, optOut: true };

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestPopover, actionsRef, onOpenChangeComplete, flags } = $props();
							let open = $state(true);
						</script>
						<TestPopover
							rootProps={{
								open,
								actionsRef,
								onOpenChange: (nextOpen: boolean, details: any) => {
									if (!nextOpen && flags.optOut) {
										details.preventUnmountOnClose();
									}
									open = nextOpen;
								},
								onOpenChangeComplete: (nextOpen: boolean) => {
									onOpenChangeComplete(nextOpen);
									// An exit-animation callback that reopens right after it unmounts.
									if (!nextOpen && flags.reopenOnComplete) {
										flags.reopenOnComplete = false;
										open = true;
									}
								},
							}}
						/>
					`,
					{ props: { TestPopover, actionsRef, onOpenChangeComplete, flags } },
				);
				await act(async () => actionsRef.current!.close());
				expect(screen.queryByRole('dialog')).not.toBe(null);

				await act(async () => actionsRef.current!.unmount());
				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

				flags.optOut = false;
				await user.click(screen.getByRole('button', { name: 'Toggle' }));
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
			});

			it('completes closing once when `unmount` is called twice in one batch', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				const onOpenChangeComplete = vi.fn();
				const { user } = await render(TestPopover, {
					props: {
						rootProps: {
							defaultOpen: true,
							actionsRef,
							onOpenChangeComplete,
							onOpenChange: (open: boolean, details: any) => {
								if (!open) {
									details.preventUnmountOnClose();
								}
							},
						},
					},
				});

				await user.click(screen.getByRole('button', { name: 'Toggle' }));
				expect(screen.queryByRole('dialog')).not.toBe(null);

				await act(async () => {
					actionsRef.current!.unmount();
					actionsRef.current!.unmount();
				});
				expect(screen.queryByRole('dialog')).toBe(null);
				expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
			});

			it('closes the popover when the `close` method is called', async () => {
				const actionsRef: { current: Popover.Root.Actions | null } = { current: null };
				await render(TestPopover, { props: { rootProps: { defaultOpen: true, actionsRef } } });

				await act(async () => {
					actionsRef.current!.close();
				});

				await waitFor(() => {
					expect(screen.queryByText('Content')).toBe(null);
				});
			});
		});

		describe('prop: modal', () => {
			it('should render an internal backdrop when `true`', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						<div>
							<TestPopover rootProps={{ modal: true }} />
							<button>Outside</button>
						</div>
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const positioner = screen.getByTestId('positioner');

				expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
			});

			it('should only render focus guards inside the popup when `true`', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<Popover.Close>Close</Popover.Close>{/snippet}
						<div>
							<TestPopover rootProps={{ modal: true }} popupProps={{ children }} />
						</div>
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				expect(
					trigger.previousElementSibling?.hasAttribute('data-base-ui-focus-guard') ?? false,
				).toBe(false);
				expect(trigger.nextElementSibling?.hasAttribute('data-base-ui-focus-guard') ?? false).toBe(
					false,
				);
				expect(
					document.querySelectorAll('[data-base-ui-focus-guard][data-type="inside"]'),
				).toHaveLength(2);
			});

			it('should keep trigger focus guards when `true` without a close part', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						{#snippet children()}<input data-testid="input-inside" />{/snippet}
						{#snippet afterTrigger()}<input data-testid="focus-target" />{/snippet}
						<div>
							<TestPopover
								rootProps={{ defaultOpen: true, modal: true }}
								popupProps={{ children }}
								{afterTrigger}
							/>
						</div>
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				expect(trigger.previousElementSibling).toHaveAttribute('data-base-ui-focus-guard');
				expect(trigger.nextElementSibling).toHaveAttribute('data-base-ui-focus-guard');

				await act(async () => {
					screen.getByTestId('input-inside').focus();
				});

				await user.tab();

				expect(screen.getByTestId('focus-target')).toHaveFocus();

				await waitFor(() => {
					expect(screen.queryByTestId('popover-popup')).toBe(null);
				});
			});

			it('should not render an internal backdrop when `false`', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestPopover } = $props();</script>
						<div>
							<TestPopover rootProps={{ modal: false }} />
							<button>Outside</button>
						</div>
					`,
					{ props: { TestPopover } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const positioner = screen.getByTestId('positioner');

				expect(positioner.previousElementSibling).toBe(null);
			});

			describe('with openOnHover', () => {
				clock.withFakeTimers();

				it('enables modal behavior after a hover-open is clicked', async () => {
					await render(TestPopover, {
						props: { rootProps: { modal: true }, triggerProps: { openOnHover: true, delay: 0 } },
					});

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger);

					await flushMicrotasks();
					expect(screen.queryByRole('dialog')).not.toBe(null);

					const positioner = screen.getByTestId('positioner');
					expect(positioner.previousElementSibling).toBe(null);

					await clock.tick(PATIENT_CLICK_THRESHOLD - 1);
					fireEvent.click(trigger);

					await flushMicrotasks();

					expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
				});

				it('reopens on hover after an impatient click is followed by a close button press', async () => {
					await render(
						svelte`
							<script lang="ts">let { TestPopover } = $props();</script>
							{#snippet children()}<Popover.Close>Close</Popover.Close>{/snippet}
							<TestPopover triggerProps={{ openOnHover: true, delay: 100 }} popupProps={{ children }} />
						`,
						{ props: { TestPopover } },
					);

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

					await clock.tick(100);
					await flushMicrotasks();

					expect(screen.queryByRole('dialog')).not.toBe(null);

					await clock.tick(PATIENT_CLICK_THRESHOLD - 1);
					fireEvent.click(trigger);
					await flushMicrotasks();

					fireEvent.click(screen.getByRole('button', { name: 'Close' }));
					await flushMicrotasks();

					expect(screen.queryByRole('dialog')).toBe(null);

					// Re-enter with mouse events only. A fresh pointerenter can be
					// missed after the click-driven close, but hover should still work.
					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

					await clock.tick(100);
					await flushMicrotasks();

					expect(screen.queryByRole('dialog')).not.toBe(null);
				});
			});
		});

		describe.skipIf(isJSDOM)('scroll locking', () => {
			describe('touch scroll lock', () => {
				it('applies scroll lock when a touch-opened popup covers the viewport width', async () => {
					await render(svelte`
						<Popover.Root modal>
							<Popover.Trigger>Open</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" style="width: calc(100vw - 10px)">
									<Popover.Popup>Content</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					`);

					const trigger = screen.getByRole('button', { name: 'Open' });

					fireEvent.pointerDown(trigger, { pointerType: 'touch' });
					fireEvent.mouseDown(trigger);
					fireEvent.click(trigger, { detail: 1 });

					const popup = await screen.findByRole('dialog');
					const doc = popup.ownerDocument;

					await waitFor(() => {
						expect(isScrollLocked(doc)).toBe(true);
					});
				});

				it('does not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
					await render(svelte`
						<Popover.Root modal>
							<Popover.Trigger>Open</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" style="width: 240px">
									<Popover.Popup>Content</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					`);

					const trigger = screen.getByRole('button', { name: 'Open' });

					fireEvent.pointerDown(trigger, { pointerType: 'touch' });
					fireEvent.mouseDown(trigger);
					fireEvent.click(trigger, { detail: 1 });

					const popup = await screen.findByRole('dialog');
					const doc = popup.ownerDocument;

					await act(async () => {
						await new Promise<void>((resolve) => {
							requestAnimationFrame(() => resolve());
						});
					});

					expect(isScrollLocked(doc)).toBe(false);
				});
			});
		});

		describe('nested popup interactions', () => {
			it('returns focus through nested programmatic popovers in close order', async () => {
				const { user } = await render(svelte`
					<script lang="ts">
						let childOpen = $state(false);
					</script>
					<Popover.Root>
						<Popover.Trigger>Parent trigger</Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner>
								<Popover.Popup data-testid="parent-popup">
									<button type="button" onclick={() => (childOpen = true)}>
										Open child programmatically
									</button>

									<Popover.Root
										open={childOpen}
										triggerId="child-reference"
										onOpenChange={(next) => (childOpen = next)}
									>
										<Popover.Trigger id="child-reference">Child reference</Popover.Trigger>
										<Popover.Portal>
											<Popover.Positioner>
												<Popover.Popup data-testid="child-popup">
													<Popover.Close>Close child</Popover.Close>
												</Popover.Popup>
											</Popover.Positioner>
										</Popover.Portal>
									</Popover.Root>

									<Popover.Close>Close parent</Popover.Close>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				`);

				const parentTrigger = screen.getByRole('button', { name: 'Parent trigger' });
				await user.click(parentTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('parent-popup')).not.toBe(null);
				});

				const childOpener = screen.getByRole('button', {
					name: 'Open child programmatically',
				});
				await user.click(childOpener);

				await waitFor(() => {
					expect(screen.queryByTestId('child-popup')).not.toBe(null);
				});

				await user.click(screen.getByRole('button', { name: 'Close child' }));

				await waitFor(() => {
					expect(screen.queryByTestId('child-popup')).toBe(null);
				});
				expect(childOpener).toHaveFocus();
				expect(screen.queryByTestId('parent-popup')).not.toBe(null);

				await user.click(screen.getByRole('button', { name: 'Close parent' }));

				await waitFor(() => {
					expect(screen.queryByTestId('parent-popup')).toBe(null);
				});
				expect(parentTrigger).toHaveFocus();
			});

			it('keeps the parent popover open when press starts in nested popover and ends outside', async () => {
				await render(svelte`
					<div>
						<button type="button" data-testid="outside">Outside</button>

						<Popover.Root defaultOpen>
							<Popover.Trigger>Parent</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner>
									<Popover.Popup data-testid="parent-popup">
										<Popover.Root>
											<Popover.Trigger>Child</Popover.Trigger>
											<Popover.Portal>
												<Popover.Positioner>
													<Popover.Popup data-testid="child-popup">Child content</Popover.Popup>
												</Popover.Positioner>
											</Popover.Portal>
										</Popover.Root>
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					</div>
				`);

				expect(screen.queryByTestId('parent-popup')).not.toBe(null);

				const childTrigger = screen.getByRole('button', { name: 'Child' });

				fireEvent.click(childTrigger);

				const childPopup = await screen.findByTestId('child-popup');
				const outside = screen.getByTestId('outside');

				fireEvent.pointerDown(childPopup, { pointerType: 'mouse', button: 0 });
				fireEvent.click(outside);

				await waitFor(() => {
					expect(screen.queryByTestId('parent-popup')).not.toBe(null);
				});
				expect(screen.queryByTestId('child-popup')).not.toBe(null);
			});

			// PENDING(combobox): the snapshot Combobox does not join the popover's floating tree, so a
			// touch inside its popup reads as an outside press.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('should not close popover when scrolling nested popup on touch', async () => {
				const fruits = Array.from({ length: 50 }, (_, i) => i);
				// PORT: Base UI renders the items with a `Combobox.List` children function. The
				// snapshot's `Combobox.List` takes no function, so the items render in an `{#each}`.
				await render(
					svelte`
						<script lang="ts">let { TestPopover, fruits } = $props();</script>
						{#snippet children()}
							<Combobox.Root items={fruits} defaultOpen>
								<Combobox.Input placeholder="Choose a fruit" />
								<Combobox.Portal>
									<Combobox.Positioner>
										<Combobox.Popup
											data-testid="combobox-popup"
											style="max-height: 200px; overflow: auto"
										>
											<Combobox.List>
												{#each fruits as item (item)}
													<Combobox.Item value={item} style="height: 100px">{item}</Combobox.Item>
												{/each}
											</Combobox.List>
										</Combobox.Popup>
									</Combobox.Positioner>
								</Combobox.Portal>
							</Combobox.Root>
						{/snippet}
						<TestPopover rootProps={{ defaultOpen: true }} popupProps={{ children }} />
					`,
					{ props: { TestPopover, fruits } },
				);

				const popoverPopup = screen.getByTestId('popover-popup');
				expect(popoverPopup).not.toBe(null);

				await flushMicrotasks();

				const comboboxPopup = screen.getByTestId('combobox-popup');
				expect(comboboxPopup).not.toBe(null);

				// Simulate touch scroll: touchstart + touchmove on the scrollable list
				const touch1 = new Touch({
					identifier: 1,
					target: comboboxPopup,
					clientX: 100,
					clientY: 100,
				});

				fireEvent.touchStart(comboboxPopup, {
					touches: [touch1],
				});

				// Wait for the markInsideReactTree timeout to finish
				await new Promise((resolve) => {
					setTimeout(resolve);
				});

				const touch2 = new Touch({
					identifier: 1,
					target: comboboxPopup,
					clientX: 100,
					clientY: 50,
				});

				fireEvent.touchMove(comboboxPopup, {
					touches: [touch2],
				});

				fireEvent.touchEnd(comboboxPopup, {
					changedTouches: [touch2],
				});

				await flushMicrotasks();

				expect(screen.queryByTestId('popover-popup')).not.toBe(null);
				expect(screen.queryByTestId('combobox-popup')).not.toBe(null);
			});

			it('should close child popover when clicking parent popover', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import ContainedTriggerPopover from './fixtures/ContainedTriggerPopover.svelte';
							let { TestPopover } = $props();
						</script>
						{#snippet children()}
							<ContainedTriggerPopover
								triggerProps={{ 'data-testid': 'child-trigger' }}
								popupProps={{ 'data-testid': 'child-popup', children: null }}
							/>
						{/snippet}
						<TestPopover
							triggerProps={{ 'data-testid': 'parent-trigger' }}
							popupProps={{ 'data-testid': 'parent-popup', children }}
						/>
					`,
					{ props: { TestPopover } },
				);

				expect(screen.queryByTestId('parent-popup')).toBe(null);
				expect(screen.queryByTestId('child-popup')).toBe(null);

				const parentTrigger = screen.getByTestId('parent-trigger');
				await user.click(parentTrigger);
				await flushMicrotasks();

				const parentPopup = screen.getByTestId('parent-popup');

				expect(parentPopup).not.toBe(null);
				expect(screen.queryByTestId('child-popup')).toBe(null);

				const childTrigger = screen.getByTestId('child-trigger');
				await user.click(childTrigger);
				await flushMicrotasks();

				expect(parentPopup).not.toBe(null);
				expect(screen.getByTestId('child-popup')).not.toBe(null);

				await user.click(parentPopup);
				await flushMicrotasks();

				expect(screen.queryByTestId('parent-popup')).not.toBe(null);
				expect(screen.queryByTestId('child-popup')).toBe(null);
			});
		});
	});

	describe('preventUnmountOnClose()', () => {
		it('does not leak from a canceled close into a synchronous second close', async () => {
			const popover = Popover.createHandle();

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { popover } = $props();
						let closeAttempts = 0;
					</script>
					<button type="button" onclick={() => popover.close()}>Close popover</button>
					<Popover.Root
						handle={popover}
						defaultOpen
						defaultTriggerId="trigger"
						onOpenChange={(open, details) => {
							if (open) {
								return;
							}

							closeAttempts += 1;

							if (closeAttempts === 1) {
								details.preventUnmountOnClose();
								details.cancel();
								popover.close();
							}
						}}
					>
						<Popover.Trigger handle={popover} id="trigger">Toggle</Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner>
								<Popover.Popup data-testid="popup">Content</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				`,
				{ props: { popover } },
			);

			await waitFor(() => {
				expect(screen.queryByTestId('popup')).not.toBe(null);
			});

			await user.click(screen.getByRole('button', { name: 'Close popover' }));

			await waitFor(() => {
				expect(screen.queryByTestId('popup')).toBe(null);
			});
		});

		it('unmounts on a normal close after a prevented close and initially open remount', async () => {
			const popover = Popover.createHandle();

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { popover } = $props();
						let showRoot = $state(true);
						let remountOpen = $state(false);
						let preventNextUnmount = true;
					</script>
					<button type="button" onclick={() => (showRoot = false)}>Unmount root</button>
					<button
						type="button"
						onclick={() => {
							remountOpen = true;
							showRoot = true;
						}}
					>
						Remount open
					</button>
					{#if showRoot}
						<Popover.Root
							handle={popover}
							defaultOpen={remountOpen}
							defaultTriggerId="trigger"
							onOpenChange={(open, details) => {
								if (!open && preventNextUnmount) {
									preventNextUnmount = false;
									details.preventUnmountOnClose();
								}
							}}
						>
							<Popover.Trigger handle={popover} id="trigger">Toggle</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner>
									<Popover.Popup data-testid="popup">Content</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					{/if}
				`,
				{ props: { popover } },
			);
			const trigger = screen.getByRole('button', { name: 'Toggle' });

			await user.click(trigger);
			await waitFor(() => {
				expect(screen.queryByTestId('popup')).not.toBe(null);
			});

			await user.click(trigger);
			await waitFor(() => {
				expect(trigger).not.toHaveAttribute('data-popup-open');
			});
			expect(screen.queryByTestId('popup')).not.toBe(null);

			await user.click(screen.getByRole('button', { name: 'Unmount root' }));
			expect(screen.queryByTestId('popup')).toBe(null);

			await user.click(screen.getByRole('button', { name: 'Remount open' }));
			await waitFor(() => {
				expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('data-popup-open');
			});
			expect(screen.queryByTestId('popup')).not.toBe(null);

			await user.click(screen.getByRole('button', { name: 'Toggle' }));
			await waitFor(() => {
				expect(screen.queryByTestId('popup')).toBe(null);
			});
		});
	});

	// Svelte-only: a keyed replacement mounts before the outgoing Root's outro ends, and the
	// outgoing Root's cleanup must not clear the actions the replacement assigned. Chromium only:
	// jsdom has no `element.animate`, which Svelte's transitions run on.
	it.skipIf(isJSDOM)('keeps a shared actionsRef on the Root that replaced it', async () => {
		const actionsRef: { current: PopoverRootActions | null } = { current: null };
		const { user } = await render(KeyedRootPopover, { props: { actionsRef } });
		const first = actionsRef.current;
		expect(first).not.toBe(null);

		await user.click(screen.getByRole('button', { name: 'Replace' }));
		await waitFor(() => expect(screen.queryByText('Trigger 1')).toBe(null));

		expect(actionsRef.current).not.toBe(null);
		expect(actionsRef.current).not.toBe(first);
	});
});
