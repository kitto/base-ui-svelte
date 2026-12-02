// Ported from mui/base-ui packages/react/src/menu/root/MenuRoot.test.tsx @ v1.9.0
//
// Svelte shape: `ContainedTriggerMenu` and `DetachedTriggerMenu` are `fixtures/TestMenu.svelte`
// with `mode`; `popupProps.children` is its `popupChildren` snippet. Module-level
// `userEvent.keyboard` calls use the `user` from `render`; `userEvent.hover` stays module-level,
// as its fresh pointer state fires no `mouseleave` on the previously hovered element.
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { userEvent } from '@testing-library/user-event';
import { Menu } from '../../../src/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';
import { PATIENT_CLICK_THRESHOLD } from '../../../src/base/react/internals/constants.js';
import {
	act,
	createRenderer,
	enterWithMouse,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	isScrollLocked,
	moveMouse,
	popupConformanceTests,
	resetBrowserPointer,
	screen,
	svelte,
	wait,
	waitFor,
	waitSingleFrame,
} from '../../utils/index.js';
import TestMenu from './fixtures/TestMenu.svelte';

const modes = [
	{ name: 'contained triggers', mode: 'contained' },
	{ name: 'detached triggers', mode: 'detached' },
] as const;

const NestedMenuWithModalProp = svelte`
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.SubmenuRoot defaultOpen {...{ modal: false }}>
						<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup />
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
`;

describe('<Menu.Root />', () => {
	beforeEach(resetBrowserPointer);

	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	it('returns focus on Escape after a controlled root ignores a Shift+Tab close', async () => {
		const { user } = await render(
			svelte`
				<script lang="ts">
					import { REASONS } from '../../../src/base/react/internals/reasons.js';
					let open = $state(false);
				</script>
				<Menu.Root
					modal={false}
					{open}
					onOpenChange={(nextOpen, details) => {
						if (details.reason !== REASONS.focusOut) {
							open = nextOpen;
						}
					}}
				>
					<Menu.Trigger>Toggle</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
		);
		const trigger = screen.getByRole('button', { name: 'Toggle' });
		await user.click(trigger);
		await waitFor(() => {
			expect(screen.getByRole('menu')).toHaveFocus();
		});

		await user.tab({ shift: true });
		expect(trigger).toHaveFocus();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');

		await user.keyboard('{ArrowDown}');
		await waitFor(() => {
			expect(screen.getByRole('menuitem')).toHaveFocus();
		});

		await user.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('menu')).toBe(null);
		});
		expect(trigger).toHaveFocus();
	});

	it('keeps focus in the menu when a Shift+Tab close is canceled', async () => {
		const { user } = await render(
			svelte`
				<Menu.Root
					defaultOpen
					onOpenChange={(open, details) => {
						if (!open) {
							details.cancel();
						}
					}}
				>
					<Menu.Trigger>Toggle</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
		);

		const menu = screen.getByRole('menu');
		await waitFor(() => {
			expect(menu).toHaveFocus();
		});

		await user.tab({ shift: true });

		expect(menu).toHaveFocus();
		expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-expanded', 'true');
	});

	popupConformanceTests({
		createComponent: svelte`
			<script lang="ts">let { root, trigger, portal, popup } = $props();</script>
			<Menu.Root {...root}>
				<Menu.Trigger {...trigger}>Open menu</Menu.Trigger>
				<Menu.Portal {...portal}>
					<Menu.Positioner>
						<Menu.Popup {...popup}>
							<Menu.Item>Item</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
		render,
		triggerMouseAction: 'click',
		expectedPopupRole: 'menu',
	});

	describe.skipIf(isJSDOM)('hover opening', () => {
		it('stays open while the pointer crosses the gap from the trigger to the popup', async () => {
			await render(svelte`
				<Menu.Root modal={false}>
					<Menu.Trigger data-testid="trigger" openOnHover delay={0}>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner sideOffset={24}>
							<Menu.Popup data-testid="popup">
								<Menu.Item data-testid="item">One</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByTestId('trigger');
			enterWithMouse(trigger);
			await waitFor(() => {
				expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});
			await act(async () => {
				await waitSingleFrame();
				await waitSingleFrame();
			});

			const triggerRect = trigger.getBoundingClientRect();
			const item = screen.getByTestId('item');
			const itemRect = item.getBoundingClientRect();
			expect(itemRect.top - triggerRect.bottom).toBeGreaterThanOrEqual(20);
			const x = Math.min(triggerRect.right, itemRect.right) - 5;

			fireEvent.mouseLeave(trigger, {
				clientX: x,
				clientY: triggerRect.bottom + 1,
				relatedTarget: document.body,
			});
			for (let y = triggerRect.bottom + 4; y < itemRect.top; y += 4) {
				fireEvent.mouseMove(document.body, { clientX: x, clientY: y });
			}
			enterWithMouse(item, { clientX: x, clientY: itemRect.top + 2 });
			await act(async () => {
				await waitSingleFrame();
				await waitSingleFrame();
			});

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.getByTestId('popup')).toBeVisible();
		});
	});

	describe('opening', () => {
		const OpeningMenu = svelte`
			<script lang="ts">
				import RenderNextMicrotask from './fixtures/RenderNextMicrotask.svelte';
				let { deferred = false } = $props();
			</script>
			<Menu.Root>
				<Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							{#if deferred}
								<RenderNextMicrotask>
									<Menu.Item>One</Menu.Item>
									<Menu.Item>Two</Menu.Item>
								</RenderNextMicrotask>
							{:else}
								<Menu.Item>One</Menu.Item>
								<Menu.Item>Two</Menu.Item>
							{/if}
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`;

		it('highlights the first item when the items render a microtask after a keyboard opening', async () => {
			const { user } = await render(OpeningMenu, { props: { deferred: true } });

			await act(async () => {
				screen.getByTestId('trigger').focus();
			});
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
			});
		});

		it.skipIf(isJSDOM).each([
			{ name: 'a zero-size press', init: { width: 0, height: 0 } },
			{ name: "Chrome's 1x1 pressureless press", init: { width: 1, height: 1, pressure: 0 } },
		])('moves focus to the first item after a screen reader $name', async ({ init }) => {
			await render(OpeningMenu);
			const trigger = screen.getByTestId('trigger');

			// Screen readers synthesize the press; the click itself can still report `detail: 1`.
			fireEvent.pointerDown(trigger, { pointerType: 'mouse', buttons: 0, ...init });
			fireEvent.mouseDown(trigger, { detail: 1 });
			fireEvent.pointerUp(trigger, { pointerType: 'mouse', ...init });
			fireEvent.mouseUp(trigger, { detail: 1 });
			fireEvent.click(trigger, { detail: 1 });

			await waitFor(() => {
				expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
			});
		});
	});

	// PENDING(filter-dropdown): Base UI registers popupListConformanceTests here with a `Menu.List`
	// scroller. `Menu.List` and the suite port with the filter-dropdown unit.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('popupListConformanceTests', () => {});

	it('warns that nested menus ignore the modal prop', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		await render(NestedMenuWithModalProp);

		expect(warnSpy).toHaveBeenCalledWith(
			'Base UI: The `modal` prop is not supported on nested menus. It will be ignored.',
		);
	});

	it.skipIf(!isJSDOM)('does not emit the nested modal warning in production', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const originalNodeEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = 'production';

		try {
			await render(NestedMenuWithModalProp);
			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			process.env.NODE_ENV = originalNodeEnv;
		}
	});

	// All these tests run for contained and detached triggers.
	// The rendered menu has the same structure in most cases.
	describe.for(modes)('when using $name', ({ mode }) => {
		it('sets aria-orientation on a horizontal popup', async () => {
			await render(TestMenu, {
				props: { mode, rootProps: { defaultOpen: true, orientation: 'horizontal' } },
			});

			expect(screen.getByRole('menu')).toHaveAttribute('aria-orientation', 'horizontal');
		});

		it('does not render aria-orientation on a vertical popup', async () => {
			await render(TestMenu, { props: { mode, rootProps: { defaultOpen: true } } });

			// `menu` is implicitly vertical.
			expect(screen.getByRole('menu')).not.toHaveAttribute('aria-orientation');
		});

		describe('keyboard navigation', () => {
			it('changes the highlighted item using the arrow keys', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[Enter]');

				const item1 = screen.getByTestId('item-1');
				const item2 = screen.getByTestId('item-2');
				const item3 = screen.getByTestId('item-3');

				await waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(item2).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(item3).toHaveFocus();
				});

				await user.keyboard('{ArrowUp}');
				await waitFor(() => {
					expect(item2).toHaveFocus();
				});
			});

			it.skipIf(isJSDOM)('navigates across grouped items with arrow keys and text', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
						</script>
						<TestMenu {mode}>
							{#snippet popupChildren()}
								<Menu.Group>
									<Menu.Item>Apple</Menu.Item>
									<Menu.Item>Banana</Menu.Item>
								</Menu.Group>
								<Menu.Group>
									<Menu.Item>Cherry</Menu.Item>
								</Menu.Group>
							{/snippet}
						</TestMenu>
					`,
					{ props: { mode } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});
				await user.keyboard('[Enter]');

				const apple = screen.getByRole('menuitem', { name: 'Apple' });
				const banana = screen.getByRole('menuitem', { name: 'Banana' });
				const cherry = screen.getByRole('menuitem', { name: 'Cherry' });

				await waitFor(() => {
					expect(apple).toHaveFocus();
				});
				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(banana).toHaveFocus();
				});
				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(cherry).toHaveFocus();
				});

				await act(async () => {
					apple.focus();
				});
				await user.keyboard('c');
				await waitFor(() => {
					expect(cherry).toHaveFocus();
				});
			});

			it('closes with a `detail === 0` click event on keyboard item activation', async () => {
				const openChangeSpy = vi.fn();

				const { user } = await render(TestMenu, {
					props: { mode, rootProps: { onOpenChange: openChangeSpy } },
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[Enter]');

				const item1 = screen.getByTestId('item-1');
				await waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await user.keyboard('[Enter]');

				await waitFor(() => {
					expect(openChangeSpy.mock.lastCall?.[0]).toBe(false);
				});

				expect(openChangeSpy.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				// Keyboard activation clicks carry `detail === 0`, which MenuRoot classifies
				// as a keyboard (instant) activation.
				expect((openChangeSpy.mock.lastCall![1].event as MouseEvent).detail).toBe(0);
			});

			it('changes the highlighted item using the Home and End keys', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[Enter]');
				const item1 = screen.getByTestId('item-1');
				const item5 = screen.getByTestId('item-5');

				await waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await user.keyboard('{End}');
				await waitFor(() => {
					expect(item5).toHaveFocus();
				});

				await user.keyboard('{Home}');
				await waitFor(() => {
					expect(item1).toHaveFocus();
				});
			});

			it('includes disabled items during keyboard navigation', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[Enter]');

				const item1 = screen.getByTestId('item-1');
				const item2 = screen.getByTestId('item-2');
				const disabledItem3 = screen.getByTestId('item-3');

				await waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');

				await waitFor(() => {
					expect(item2).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');

				await waitFor(() => {
					expect(disabledItem3).toHaveFocus();
				});

				expect(disabledItem3).toHaveAttribute('aria-disabled', 'true');
			});

			it.skipIf(isJSDOM)('skips items hidden with CSS during keyboard navigation', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
						</script>
						<TestMenu {mode}>
							{#snippet popupChildren()}
								<Menu.Item data-testid="item-1" style="display: none">Item 1</Menu.Item>
								<Menu.Item data-testid="item-2">Item 2</Menu.Item>
								<Menu.Item data-testid="item-3">Item 3</Menu.Item>
							{/snippet}
						</TestMenu>
					`,
					{ props: { mode } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[Enter]');

				const hiddenItem = screen.getByTestId('item-1');
				const item2 = screen.getByTestId('item-2');
				const item3 = screen.getByTestId('item-3');

				await waitFor(() => {
					expect(item2).toHaveFocus();
				});
				expect(hiddenItem).toHaveAttribute('tabindex', '-1');

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(item3).toHaveFocus();
				});

				await user.keyboard('{ArrowUp}');
				await waitFor(() => {
					expect(item2).toHaveFocus();
				});
			});

			describe('text navigation', () => {
				const LabeledItemsMenu = svelte`
					<script lang="ts">
						import TestMenu from './fixtures/TestMenu.svelte';
						let { mode, open = undefined, labels } = $props();
					</script>
					<TestMenu {mode} rootProps={open === undefined ? {} : { open }}>
						{#snippet popupChildren()}
							{#each labels as label (label)}
								<Menu.Item>{label}</Menu.Item>
							{/each}
						{/snippet}
					</TestMenu>
				`;

				it.skipIf(isJSDOM)('changes the highlighted item', async () => {
					const { user } = await render(LabeledItemsMenu, {
						props: { mode, open: true, labels: ['Aa', 'Ba', 'Bb', 'Ca', 'Cb', 'Cd'] },
					});

					const items = screen.getAllByRole('menuitem');

					await act(async () => {
						items[0].focus();
					});

					await user.keyboard('c');
					await waitFor(() => {
						expect(screen.getByText('Ca')).toHaveFocus();
					});

					expect(screen.getByText('Ca')).toHaveAttribute('tabindex', '0');

					await user.keyboard('d');
					await waitFor(() => {
						expect(screen.getByText('Cd')).toHaveFocus();
					});

					expect(screen.getByText('Cd')).toHaveAttribute('tabindex', '0');
				});

				it.skipIf(isJSDOM)('skips items hidden with CSS in text navigation', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TestMenu from './fixtures/TestMenu.svelte';
								let { mode } = $props();
							</script>
							<TestMenu {mode} rootProps={{ open: true }}>
								{#snippet popupChildren()}
									<Menu.Item data-testid="item-hidden" style="display: none">Apple</Menu.Item>
									<Menu.Item data-testid="item-apricot">Apricot</Menu.Item>
									<Menu.Item data-testid="item-banana">Banana</Menu.Item>
								{/snippet}
							</TestMenu>
						`,
						{ props: { mode } },
					);

					const hiddenItem = screen.getByTestId('item-hidden');
					const apricotItem = screen.getByTestId('item-apricot');
					const bananaItem = screen.getByTestId('item-banana');

					await act(async () => {
						bananaItem.focus();
					});

					await user.keyboard('a');
					await waitFor(() => {
						expect(apricotItem).toHaveFocus();
					});

					expect(hiddenItem).toHaveAttribute('tabindex', '-1');
				});

				it.skipIf(isJSDOM)('skips natively disabled items in text navigation', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TestMenu from './fixtures/TestMenu.svelte';
								let { mode } = $props();
							</script>
							<TestMenu {mode} rootProps={{ open: true }}>
								{#snippet popupChildren()}
									<Menu.Item>Apple</Menu.Item>
									<Menu.Item data-testid="item-banana" nativeButton>
										{#snippet render({ children, ...props })}
											<button {...props} type="button" disabled>{@render children?.()}</button>
										{/snippet}
										Banana
									</Menu.Item>
									<Menu.Item data-testid="item-blueberry">Blueberry</Menu.Item>
								{/snippet}
							</TestMenu>
						`,
						{ props: { mode } },
					);

					const appleItem = screen.getByText('Apple');
					const bananaItem = screen.getByTestId('item-banana');
					const blueberryItem = screen.getByTestId('item-blueberry');

					await act(async () => {
						appleItem.focus();
					});

					await user.keyboard('b');
					await waitFor(() => {
						expect(blueberryItem).toHaveFocus();
					});

					expect(bananaItem).toHaveAttribute('tabindex', '-1');
					expect(bananaItem).not.toHaveAttribute('data-highlighted');
				});

				it.skipIf(!isJSDOM)(
					'changes the highlighted item using text navigation on label prop',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">
									import TestMenu from './fixtures/TestMenu.svelte';
									let { mode } = $props();
								</script>
								<TestMenu {mode}>
									{#snippet popupChildren()}
										<Menu.Item label="Aa">1</Menu.Item>
										<Menu.Item label="Ba">2</Menu.Item>
										<Menu.Item label="Bb">3</Menu.Item>
										<Menu.Item label="Ca">4</Menu.Item>
									{/snippet}
								</TestMenu>
							`,
							{ props: { mode } },
						);

						const trigger = screen.getByRole('button', { name: 'Toggle' });
						await user.click(trigger);
						const items = screen.getAllByRole('menuitem');
						await flushMicrotasks();

						await user.keyboard('b');
						await waitFor(() => {
							expect(items[1]).toHaveFocus();
						});

						await waitFor(() => {
							expect(items[1]).toHaveAttribute('tabindex', '0');
						});

						await user.keyboard('b');
						await waitFor(() => {
							expect(items[2]).toHaveFocus();
						});

						await waitFor(() => {
							expect(items[2]).toHaveAttribute('tabindex', '0');
						});

						await user.keyboard('b');
						await waitFor(() => {
							expect(items[2]).toHaveFocus();
						});

						await waitFor(() => {
							expect(items[2]).toHaveAttribute('tabindex', '0');
						});
					},
				);

				it.skipIf(isJSDOM)('skips the non-stringifiable items', async () => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TestMenu from './fixtures/TestMenu.svelte';
								let { mode } = $props();
							</script>
							<TestMenu {mode} rootProps={{ open: true }}>
								{#snippet popupChildren()}
									<Menu.Item>Aa</Menu.Item>
									<Menu.Item>Ba</Menu.Item>
									<Menu.Item />
									<Menu.Item><div>Nested Content</div></Menu.Item>
									<Menu.Item>{undefined}</Menu.Item>
									<Menu.Item>{null}</Menu.Item>
									<Menu.Item>Bc</Menu.Item>
								{/snippet}
							</TestMenu>
						`,
						{ props: { mode } },
					);

					const items = screen.getAllByRole('menuitem');

					await act(async () => {
						items[0].focus();
					});

					await user.keyboard('b');
					await waitFor(() => {
						expect(screen.getByText('Ba')).toHaveFocus();
					});
					expect(screen.getByText('Ba')).toHaveAttribute('tabindex', '0');

					await user.keyboard('c');
					await waitFor(() => {
						expect(screen.getByText('Bc')).toHaveFocus();
					});
					expect(screen.getByText('Bc')).toHaveAttribute('tabindex', '0');
				});

				it.skipIf(isJSDOM)('navigate to options with diacritic characters', async () => {
					const { user } = await render(LabeledItemsMenu, {
						props: { mode, open: true, labels: ['Aa', 'Ba', 'Bb', 'Bą'] },
					});

					const items = screen.getAllByRole('menuitem');

					await act(async () => {
						items[0].focus();
					});

					await user.keyboard('b');
					await waitFor(() => {
						expect(screen.getByText('Ba')).toHaveFocus();
					});
					expect(screen.getByText('Ba')).toHaveAttribute('tabindex', '0');

					await user.keyboard('ą');
					await waitFor(() => {
						expect(screen.getByText('Bą')).toHaveFocus();
					});
					expect(screen.getByText('Bą')).toHaveAttribute('tabindex', '0');
				});

				it.skipIf(isJSDOM)(
					'navigate to next options that begin with diacritic characters',
					async () => {
						const { user } = await render(LabeledItemsMenu, {
							props: { mode, open: true, labels: ['Aa', 'ąa', 'ąb', 'ąc'] },
						});

						const items = screen.getAllByRole('menuitem');

						await act(async () => {
							items[0].focus();
						});

						await user.keyboard('ą');
						await waitFor(() => {
							expect(screen.getByText('ąa')).toHaveFocus();
						});
						expect(screen.getByText('ąa')).toHaveAttribute('tabindex', '0');
					},
				);

				it.skipIf(isJSDOM)(
					'does not trigger the onClick event when Space is pressed during text navigation',
					async () => {
						const handleClick = vi.fn();

						const { user } = await render(
							svelte`
								<script lang="ts">
									import TestMenu from './fixtures/TestMenu.svelte';
									let { mode, handleClick } = $props();
								</script>
								<TestMenu {mode} rootProps={{ open: true }}>
									{#snippet popupChildren()}
										<Menu.Item onclick={() => handleClick()}>Item One</Menu.Item>
										<Menu.Item onclick={() => handleClick()}>Item Two</Menu.Item>
										<Menu.Item onclick={() => handleClick()}>Item Three</Menu.Item>
									{/snippet}
								</TestMenu>
							`,
							{ props: { mode, handleClick } },
						);

						const items = screen.getAllByRole('menuitem');

						await act(async () => {
							items[0].focus();
						});

						await user.keyboard('Item T');

						expect(handleClick.mock.calls.length > 0).toBe(false);

						await waitFor(() => {
							expect(items[1]).toHaveFocus();
						});
					},
				);

				it.skipIf(isJSDOM)(
					'does not open a submenu when pressing Space during a typeahead session',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">
									import TestMenu from './fixtures/TestMenu.svelte';
									let { mode } = $props();
								</script>
								<TestMenu {mode} rootProps={{ open: true }}>
									{#snippet popupChildren()}
										<Menu.SubmenuRoot>
											<Menu.SubmenuTrigger data-testid="submenu-trigger">
												Add to Playlist
											</Menu.SubmenuTrigger>
											<Menu.Portal>
												<Menu.Positioner>
													<Menu.Popup data-testid="submenu">
														<Menu.Item>Add now</Menu.Item>
													</Menu.Popup>
												</Menu.Positioner>
											</Menu.Portal>
										</Menu.SubmenuRoot>
									{/snippet}
								</TestMenu>
							`,
							{ props: { mode } },
						);

						const submenuTrigger = screen.getByTestId('submenu-trigger');

						await act(async () => {
							submenuTrigger.focus();
						});

						await user.keyboard('Add to p');

						await waitFor(() => {
							expect(submenuTrigger).toHaveFocus();
						});

						await user.keyboard('[Space]');
						expect(screen.queryByTestId('submenu')).toBe(null);

						await user.keyboard('[Space]');
						expect(screen.queryByTestId('submenu')).toBe(null);
					},
				);

				it('opens a focused submenu trigger with Space when not typing', async () => {
					const { user } = await render(TestMenu, {
						props: { mode, rootProps: { open: true } },
					});

					const submenuTrigger = screen.getByTestId('submenu-trigger');

					await act(async () => {
						submenuTrigger.focus();
					});

					await user.keyboard('[Space]');
					expect(screen.queryByTestId('submenu')).not.toBe(null);
				});

				it.skipIf(isJSDOM)(
					'matches "Item 2" after "Item " currently matches "Item 1"',
					async () => {
						const { user } = await render(
							svelte`
							<script lang="ts">
								import TestMenu from './fixtures/TestMenu.svelte';
								let { mode } = $props();
							</script>
							<TestMenu {mode} rootProps={{ open: true }}>
								{#snippet popupChildren()}
									<Menu.Item>Item 1</Menu.Item>
									<Menu.Item data-testid="item-2">Item 2</Menu.Item>
									<Menu.Item>Item 3</Menu.Item>
								{/snippet}
							</TestMenu>
						`,
							{ props: { mode } },
						);

						const item1 = screen.getByRole('menuitem', { name: 'Item 1' });
						const item2 = screen.getByTestId('item-2');

						await act(async () => {
							item1.focus();
						});

						await user.keyboard('Item 2');
						expect(item2).toHaveFocus();
					},
				);

				it.skipIf(isJSDOM)(
					'matches a submenu trigger label after a space + numeric suffix',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">
									import TestMenu from './fixtures/TestMenu.svelte';
									let { mode } = $props();
								</script>
								<TestMenu {mode} rootProps={{ open: true }}>
									{#snippet popupChildren()}
										<Menu.Item>Item 1</Menu.Item>
										<Menu.SubmenuRoot>
											<Menu.SubmenuTrigger data-testid="submenu-trigger">Item 2</Menu.SubmenuTrigger>
											<Menu.Portal>
												<Menu.Positioner>
													<Menu.Popup data-testid="submenu">
														<Menu.Item>Nested 2.1</Menu.Item>
													</Menu.Popup>
												</Menu.Positioner>
											</Menu.Portal>
										</Menu.SubmenuRoot>
										<Menu.Item>Item 3</Menu.Item>
									{/snippet}
								</TestMenu>
							`,
							{ props: { mode } },
						);

						const item1 = screen.getByRole('menuitem', { name: 'Item 1' });
						const submenuTrigger = screen.getByTestId('submenu-trigger');

						await act(async () => {
							item1.focus();
						});

						await user.keyboard('Item 2');
						expect(submenuTrigger).toHaveFocus();
						expect(screen.queryByTestId('submenu')).toBe(null);
					},
				);
			});
		});

		describe('nested menus', () => {
			it.skipIf(isJSDOM).each([
				{ orientation: 'vertical', direction: 'ltr', openKey: 'ArrowRight', closeKey: 'ArrowLeft' },
				{ orientation: 'vertical', direction: 'rtl', openKey: 'ArrowLeft', closeKey: 'ArrowRight' },
				{ orientation: 'horizontal', direction: 'ltr', openKey: 'ArrowDown', closeKey: 'ArrowUp' },
				{ orientation: 'horizontal', direction: 'rtl', openKey: 'ArrowDown', closeKey: 'ArrowUp' },
			] as const)(
				'opens a nested menu of a $orientation $direction menu with $openKey key and closes it with $closeKey',
				async ({ orientation, direction, openKey, closeKey }) => {
					const { user } = await render(
						svelte`
							<script lang="ts">
								import TestMenu from './fixtures/TestMenu.svelte';
								let { mode, orientation, direction } = $props();
							</script>
							<DirectionProvider {direction}>
								<TestMenu
									{mode}
									rootProps={{ open: true, orientation }}
									submenuProps={{ orientation }}
								/>
							</DirectionProvider>
						`,
						{ props: { mode, orientation, direction } },
					);

					const submenuTrigger = screen.getByTestId('submenu-trigger');

					await act(async () => {
						submenuTrigger.focus();
					});

					// This check fails in JSDOM
					await waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await user.keyboard(`[${openKey}]`);

					await screen.findByTestId('submenu');

					const submenuItem1 = screen.getByTestId('item-4_1');
					await waitFor(() => {
						expect(submenuItem1).toHaveFocus();
					});

					await user.keyboard(`[${closeKey}]`);

					expect(screen.queryByTestId('submenu')).toBe(null);
					expect(submenuTrigger).toHaveFocus();
				},
			);

			it('opens submenu on click when openOnHover is false', async () => {
				const { user } = await render(TestMenu, {
					props: { mode, submenuTriggerProps: { openOnHover: false } },
				});

				const mainTrigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(mainTrigger);

				const menu = await screen.findByTestId('menu');
				expect(screen.queryByTestId('submenu')).toBe(null);

				const submenuTrigger = await screen.findByTestId('submenu-trigger');
				await user.click(submenuTrigger);

				expect(menu).not.toBe(null);
				expect(await screen.findByTestId('item-4_1')).toHaveTextContent('Item 4.1');
			});

			it('renders root menu portal ownership without an accessibility role', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const mainTrigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(mainTrigger);

				const menu = await screen.findByTestId('menu');
				const menuPortal = menu.closest('[data-base-ui-portal]');
				const menuPortalId = menuPortal?.id ?? '';
				const owner = menu.ownerDocument.querySelector('span[aria-owns]');

				expect(menuPortalId).not.toBe('');
				expect(owner).toHaveAttribute('aria-owns', menuPortalId);
				expect(owner).not.toHaveAttribute('role');
			});

			it('renders submenu portal ownership as an allowed menu child', async () => {
				const { user } = await render(TestMenu, {
					props: { mode, submenuTriggerProps: { openOnHover: false } },
				});

				const mainTrigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(mainTrigger);

				const menu = await screen.findByTestId('menu');
				const submenuTrigger = await screen.findByTestId('submenu-trigger');
				await user.click(submenuTrigger);

				const submenu = await screen.findByTestId('submenu');
				const submenuPortal = submenu.closest('[data-base-ui-portal]');
				const submenuPortalId = submenuPortal?.id ?? '';
				const owner = menu.querySelector('span[aria-owns]');

				expect(submenuPortalId).not.toBe('');
				expect(owner).toHaveAttribute('role', 'group');
				expect(owner).toHaveAttribute('aria-owns', submenuPortalId);
				expect(submenuTrigger).not.toHaveAttribute('aria-owns');
			});

			it('keeps the root menu open when a submenu opens and the trigger `render` element has a custom id', async () => {
				const onOpenChange = vi.fn();
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode, onOpenChange } = $props();
						</script>
						{#snippet customTrigger({ children, ...props })}
							<button {...props} id="custom-trigger">{@render children?.()}</button>
						{/snippet}
						<TestMenu
							{mode}
							rootProps={{ onOpenChange }}
							triggerProps={{ render: customTrigger }}
							submenuTriggerProps={{ openOnHover: false }}
						/>
					`,
					{ props: { mode, onOpenChange } },
				);

				const mainTrigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(mainTrigger);

				await screen.findByTestId('menu');

				const submenuTrigger = await screen.findByTestId('submenu-trigger');
				await user.click(submenuTrigger);

				await screen.findByTestId('submenu');

				expect(screen.getByTestId('menu')).not.toBe(null);
				expect(onOpenChange).not.toHaveBeenCalledWith(
					false,
					expect.objectContaining({ reason: REASONS.siblingOpen }),
				);
			});

			it('closes submenus when focus is lost by shift-tabbing from a nested menu', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const mainTrigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(mainTrigger);

				await screen.findByTestId('menu');
				expect(screen.queryByTestId('submenu')).toBe(null);

				const submenuTrigger = await screen.findByTestId('submenu-trigger');
				await user.hover(submenuTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('submenu')).not.toBe(null);
				});

				const submenuItem = await screen.findByTestId('item-4_1');
				await act(async () => {
					submenuItem.focus();
				});

				await waitFor(() => {
					expect(submenuItem).toHaveFocus();
				});

				// Shift+Tab should close the submenu and focus should return to the submenu trigger
				await user.keyboard('{Shift>}{Tab}{/Shift}');

				await waitFor(() => {
					expect(screen.queryByTestId('submenu')).toBe(null);
				});

				expect(submenuTrigger).toHaveFocus();
				expect(screen.getByTestId('menu')).not.toBe(null);
			});

			it('closes the entire tree when clicking outside the deepest submenu', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
						</script>
						<div>
							<TestMenu {mode} />
							<button data-testid="outside">Outside</button>
						</div>
					`,
					{ props: { mode } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(trigger);

				const menu = await screen.findByTestId('menu');
				// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
				await waitFor(() => {
					expect(menu).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await user.keyboard('[ArrowDown]');
				await user.keyboard('[ArrowDown]');
				await user.keyboard('[ArrowDown]');

				const submenuTrigger1 = await screen.findByTestId('submenu-trigger');
				await waitFor(() => {
					expect(submenuTrigger1).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await screen.findByTestId('submenu');
				await waitFor(() => {
					expect(screen.getByTestId('item-4_1')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await user.keyboard('[ArrowDown]');

				const submenuTrigger2 = await screen.findByTestId('nested-submenu-trigger');
				await waitFor(() => {
					expect(submenuTrigger2).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await screen.findByTestId('nested-submenu');

				const outside = screen.getByTestId('outside');
				await user.click(outside);

				await waitFor(() => {
					expect(screen.queryByTestId('menu')).toBe(null);
				});
				expect(screen.queryByTestId('submenu')).toBe(null);
				expect(screen.queryByTestId('nested-submenu')).toBe(null);
			});

			it.skipIf(isJSDOM)(
				'calls onOpenChange with false exactly once per menu when a submenu item is clicked',
				async () => {
					const rootOnOpenChange = vi.fn();
					const submenuOnOpenChange = vi.fn();

					const { user } = await render(TestMenu, {
						props: {
							mode,
							rootProps: { onOpenChange: rootOnOpenChange },
							submenuProps: { onOpenChange: submenuOnOpenChange },
							submenuTriggerProps: { delay: 0, closeDelay: 50 },
						},
					});

					await user.click(screen.getByRole('button', { name: 'Toggle' }));
					await screen.findByTestId('menu');

					const submenuTrigger = await screen.findByTestId('submenu-trigger');
					await user.hover(submenuTrigger);

					await waitFor(() => {
						expect(screen.queryByTestId('submenu')).not.toBe(null);
					});

					// Schedule a delayed hover close, then click the item before it fires.
					fireEvent.mouseLeave(submenuTrigger);
					fireEvent.click(screen.getByTestId('item-4_1'));

					await waitFor(() => {
						expect(screen.queryByTestId('menu')).toBe(null);
					});

					// Wait out pending hover close timers; they must not refire a close.
					await wait(100);

					const rootCloseCalls = rootOnOpenChange.mock.calls.filter((args) => args[0] === false);
					const submenuCloseCalls = submenuOnOpenChange.mock.calls.filter(
						(args) => args[0] === false,
					);
					const staleHoverCloseCalls = submenuCloseCalls.filter(
						(args) => args[1].reason === REASONS.triggerHover,
					);
					expect(rootCloseCalls.length).toBe(1);
					expect(submenuCloseCalls.length).toBe(1);
					expect(staleHoverCloseCalls.length).toBe(0);
				},
			);

			it.skipIf(isJSDOM)(
				'returns focus to submenu triggers when closing nested menus',
				async () => {
					const { user } = await render(TestMenu, { props: { mode } });

					const trigger = screen.getByRole('button', { name: 'Toggle' });
					await user.click(trigger);

					const menu = await screen.findByTestId('menu');
					// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
					await waitFor(() => {
						expect(menu).toHaveFocus();
					});

					await user.keyboard('[ArrowDown]');
					await user.keyboard('[ArrowDown]');
					await user.keyboard('[ArrowDown]');
					await user.keyboard('[ArrowDown]');

					const submenuTrigger = await screen.findByTestId('submenu-trigger');
					await waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await user.keyboard('[ArrowRight]');

					const nestedSubmenuTrigger = await screen.findByTestId('nested-submenu-trigger');
					await waitFor(() => {
						expect(screen.getByTestId('item-4_1')).toHaveFocus();
					});
					await user.keyboard('[ArrowDown]');
					await user.keyboard('[ArrowDown]');

					await waitFor(() => {
						expect(nestedSubmenuTrigger).toHaveFocus();
					});

					await user.keyboard('[ArrowRight]');
					await screen.findByTestId('nested-submenu');
					await waitFor(() => {
						expect(screen.getByTestId('item-4_3_1')).toHaveFocus();
					});

					await user.keyboard('[ArrowLeft]');

					await waitFor(() => {
						expect(screen.queryByTestId('nested-submenu')).toBe(null);
					});
					expect(nestedSubmenuTrigger).toHaveFocus();

					await user.keyboard('[ArrowLeft]');

					await waitFor(() => {
						expect(screen.queryByTestId('submenu')).toBe(null);
					});
					expect(submenuTrigger).toHaveFocus();
				},
			);
		});

		describe('nested popups', () => {
			it('keeps the menu and dialog open when pressing Shift+Tab inside a nested dialog', async () => {
				const { user } = await render(svelte`
					<Menu.Root>
						<Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup data-testid="menu-popup">
									<Menu.Item>Item 1</Menu.Item>
									<Dialog.Root>
										<Menu.Item closeOnClick={false} nativeButton data-testid="dialog-trigger">
											{#snippet render(props)}
												<Dialog.Trigger {...props} />
											{/snippet}
											Open Dialog
										</Menu.Item>
										<Dialog.Portal>
											<Dialog.Popup data-testid="dialog-popup">
												<button type="button" data-testid="dialog-button">Dialog Button</button>
											</Dialog.Popup>
										</Dialog.Portal>
									</Dialog.Root>
									<Menu.Item>Item 2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`);

				const menuTrigger = screen.getByTestId('menu-trigger');
				await user.click(menuTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('menu-popup')).not.toBe(null);
				});

				const dialogTrigger = screen.getByTestId('dialog-trigger');
				await user.click(dialogTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('dialog-popup')).not.toBe(null);
				});

				const dialogButton = screen.getByTestId('dialog-button');
				await act(async () => {
					dialogButton.focus();
				});

				await waitFor(() => {
					expect(dialogButton).toHaveFocus();
				});

				// Shift+Tab inside the dialog should NOT close the menu or the dialog
				await user.keyboard('{Shift>}{Tab}{/Shift}');

				await flushMicrotasks();

				// Both menu and dialog should still be open
				expect(screen.getByTestId('menu-popup')).toBeInTheDocument();
				expect(screen.getByTestId('dialog-popup')).toBeInTheDocument();
			});

			it.skipIf(isJSDOM)(
				'keeps focus in a nested alert dialog popup when the pointer leaves the triggering menu item',
				async () => {
					const { user } = await render(svelte`
						<Menu.Root>
							<Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup data-testid="menu-popup">
										<Menu.Item>Item 1</Menu.Item>
										<AlertDialog.Root>
											<Menu.Item closeOnClick={false} nativeButton data-testid="alert-dialog-trigger">
												{#snippet render(props)}
													<AlertDialog.Trigger {...props} />
												{/snippet}
												Open Alert Dialog
											</Menu.Item>
											<AlertDialog.Portal>
												<AlertDialog.Backdrop data-testid="alert-dialog-backdrop" />
												<AlertDialog.Popup data-testid="alert-dialog-popup">
													<AlertDialog.Close data-testid="alert-dialog-close">Close</AlertDialog.Close>
												</AlertDialog.Popup>
											</AlertDialog.Portal>
										</AlertDialog.Root>
										<Menu.Item>Item 2</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`);

					await user.click(screen.getByTestId('menu-trigger'));

					const alertDialogTrigger = await screen.findByTestId('alert-dialog-trigger');
					await user.click(alertDialogTrigger);

					const menuPopup = screen.getByTestId('menu-popup');
					const alertDialogPopup = await screen.findByTestId('alert-dialog-popup');

					await waitFor(() => {
						expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
					});

					fireEvent.pointerLeave(alertDialogTrigger, {
						pointerType: 'mouse',
						relatedTarget: document.body,
					});

					await waitFor(() => {
						expect(alertDialogPopup.contains(document.activeElement)).toBe(true);
					});
					expect(menuPopup.contains(document.activeElement)).toBe(false);
				},
			);

			it.skipIf(isJSDOM)(
				'keeps pending focus in a nested dialog when the pointer leaves the triggering menu item',
				async () => {
					const { user } = await render(svelte`
						<Menu.Root>
							<Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup data-testid="menu-popup">
										<Menu.Item>Item 1</Menu.Item>
										<Dialog.Root>
											<Menu.Item closeOnClick={false} data-testid="dialog-trigger">
												{#snippet render(props)}
													<Dialog.Trigger {...props} render="div" nativeButton={false} />
												{/snippet}
												Open Dialog
											</Menu.Item>
											<Dialog.Portal>
												<Dialog.Popup data-testid="dialog-popup">
													<Dialog.Close data-testid="dialog-close">Close</Dialog.Close>
												</Dialog.Popup>
											</Dialog.Portal>
										</Dialog.Root>
										<Menu.Item>Item 2</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`);

					await user.click(screen.getByTestId('menu-trigger'));

					const frameCallbacks = new Map<number, FrameRequestCallback>();
					let frameId = 0;
					const requestAnimationFrameSpy = vi
						.spyOn(window, 'requestAnimationFrame')
						.mockImplementation((callback) => {
							frameId += 1;
							frameCallbacks.set(frameId, callback);
							return frameId;
						});
					const cancelAnimationFrameSpy = vi
						.spyOn(window, 'cancelAnimationFrame')
						.mockImplementation((id) => {
							frameCallbacks.delete(id);
						});

					try {
						const dialogTrigger = await screen.findByTestId('dialog-trigger');
						fireEvent.click(dialogTrigger);
						await flushMicrotasks();
						fireEvent.pointerLeave(dialogTrigger, {
							pointerType: 'mouse',
							relatedTarget: document.body,
						});

						const dialogClose = await screen.findByTestId('dialog-close');

						await waitFor(() => {
							expect(frameCallbacks.size).toBeGreaterThan(0);
						});

						await act(() => {
							const callbacks = Array.from(frameCallbacks.values());
							frameCallbacks.clear();
							callbacks.forEach((callback) => callback(performance.now()));
						});

						await waitFor(() => {
							expect(dialogClose).toHaveFocus();
						});

						expect(screen.getByTestId('menu-popup').contains(document.activeElement)).toBe(false);
					} finally {
						requestAnimationFrameSpy.mockRestore();
						cancelAnimationFrameSpy.mockRestore();
					}
				},
			);
		});

		describe('focus management', () => {
			const MenuBetweenInputs = svelte`
				<script lang="ts">
					import TestMenu from './fixtures/TestMenu.svelte';
					let { mode, portalProps = {} } = $props();
				</script>
				<div>
					<input type="text" />
					<TestMenu {mode} {portalProps} />
					<input type="text" />
				</div>
			`;

			it('focuses the first item after the menu is opened by keyboard', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[Enter]');

				const [firstItem, ...otherItems] = screen.getAllByRole('menuitem');
				await waitFor(() => {
					expect(firstItem.tabIndex).toBe(0);
				});
				otherItems.forEach((item) => {
					expect(item.tabIndex).toBe(-1);
				});
			});

			it('focuses the first item when down arrow key opens the menu', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[ArrowDown]');

				const [firstItem, ...otherItems] = screen.getAllByRole('menuitem');
				await waitFor(() => expect(firstItem).toHaveFocus());
				expect(firstItem.tabIndex).toBe(0);
				otherItems.forEach((item) => {
					expect(item.tabIndex).toBe(-1);
				});
			});

			it('focuses the last item when up arrow key opens the menu', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[ArrowUp]');

				const items = screen.getAllByRole('menuitem');
				await waitFor(() => {
					expect(items[4]).toHaveFocus();
				});

				expect(items[4].tabIndex).toBe(0);
				[items[0], items[1], items[2], items[3]].forEach((item) => {
					expect(item.tabIndex).toBe(-1);
				});
			});

			it('focuses the trigger after the menu is closed', async () => {
				const { user } = await render(MenuBetweenInputs, { props: { mode } });

				const button = screen.getByRole('button', { name: 'Toggle' });
				await user.click(button);

				const menuItem = await screen.findAllByRole('menuitem');
				await user.click(menuItem[0]);

				expect(button).toHaveFocus();
			});

			it.skipIf(isJSDOM)(
				'focuses the trigger after Escape when the closing menu receives mouseleave',
				async () => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

					const { user } = await render(
						svelte`
							<script lang="ts">
								import TestMenu from './fixtures/TestMenu.svelte';
								let { mode } = $props();
							</script>
							{@html '<style>.transition-test-indicator { transition: transform 100ms ease-out, opacity 100ms ease-out; } .transition-test-indicator[data-ending-style] { opacity: 0; transform: scale(0.98); }</style>'}
							<TestMenu {mode} popupProps={{ class: 'transition-test-indicator' }} />
						`,
						{ props: { mode } },
					);

					const button = screen.getByRole('button', { name: 'Toggle' });
					await user.click(button);

					const firstItem = await screen.findByTestId('item-1');
					await user.hover(firstItem);

					await waitFor(() => {
						expect(firstItem).toHaveFocus();
					});

					await user.keyboard('[Escape]');

					// During an exit transition, the positioner can receive a mouseleave after Escape
					// when pointer-events change while the pointer rests over the popup.
					fireEvent.mouseLeave(screen.getByTestId('menu-positioner'), {
						relatedTarget: document.body,
					});

					await waitFor(() => {
						expect(screen.queryByRole('menu')).toBe(null);
					});
					expect(button).toHaveFocus();
				},
			);

			it.skipIf(isJSDOM)(
				'focuses the trigger after the menu is closed but not unmounted',
				async () => {
					const { user } = await render(MenuBetweenInputs, {
						props: { mode, portalProps: { keepMounted: true } },
					});

					const button = screen.getByRole('button', { name: 'Toggle' });
					await user.click(button);

					const menuItem = await screen.findAllByRole('menuitem');
					await user.click(menuItem[0]);

					await waitFor(() => {
						expect(button).toHaveFocus();
					});
				},
			);
		});

		describe('focus guards', () => {
			it('closes the menu and moves focus to the next element when tabbing forward from the open menu', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
						</script>
						<div>
							<input />
							<TestMenu {mode} rootProps={{ modal: false }} />
							<input data-testid="after" />
						</div>
					`,
					{ props: { mode } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(trigger);

				await screen.findByTestId('menu');

				const menuItem = screen.getByTestId('item-1');
				await act(async () => {
					menuItem.focus();
				});

				await user.tab();

				expect(screen.getByTestId('after')).toHaveFocus();
				await waitFor(() => {
					expect(screen.queryByTestId('menu')).toBe(null);
				});
			});

			it('closes the menu and moves focus to the trigger when shift-tabbing from the open menu', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
						</script>
						<div>
							<input data-testid="before" />
							<TestMenu {mode} />
							<input />
						</div>
					`,
					{ props: { mode } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await user.click(trigger);

				await screen.findByTestId('menu');

				const menuItem = screen.getByTestId('item-1');
				await act(async () => {
					menuItem.focus();
				});

				await user.keyboard('{Shift>}{Tab}{/Shift}');

				await waitFor(() => {
					expect(trigger).toHaveFocus();
				});

				await waitFor(() => {
					expect(screen.queryByTestId('menu')).toBe(null);
				});
			});
		});

		describe('prop: closeParentOnEsc', () => {
			it('does not close the parent menu when the Escape key is pressed by default', async () => {
				const { user } = await render(TestMenu, { props: { mode } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-1')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-2')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-3')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('submenu-trigger')).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(screen.getByTestId('item-4_1')).toHaveFocus();
				});

				await user.keyboard('[Escape]');

				const menus = screen.queryAllByRole('menu', { hidden: false });
				await waitFor(() => {
					expect(menus.length).toBe(1);
				});

				expect(menus[0].dataset.testid).toBe('menu');
			});

			it('closes the parent menu when the Escape key is pressed  if `closeParentOnEsc=true`', async () => {
				const { user } = await render(TestMenu, {
					props: { mode, submenuProps: { closeParentOnEsc: true } },
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(async () => {
					trigger.focus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-1')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-2')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('item-3')).toHaveFocus();
				});

				await user.keyboard('[ArrowDown]');
				await waitFor(() => {
					expect(screen.getByTestId('submenu-trigger')).toHaveFocus();
				});

				await user.keyboard('[ArrowRight]');
				await waitFor(() => {
					expect(screen.getByRole('menuitem', { name: 'Item 4.1' })).toHaveFocus();
				});

				await user.keyboard('[Escape]');
				await flushMicrotasks();

				expect(screen.queryByRole('menu', { hidden: false })).toBe(null);
			});
		});

		describe('prop: modal', () => {
			const MenuWithOutsideButton = svelte`
				<script lang="ts">
					import TestMenu from './fixtures/TestMenu.svelte';
					let { mode, modal } = $props();
				</script>
				<div>
					<TestMenu {mode} rootProps={{ modal }} />
					<button>Outside</button>
				</div>
			`;

			it('should render an internal backdrop when `true`', async () => {
				const { user } = await render(MenuWithOutsideButton, { props: { mode, modal: true } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				const positioner = screen.getByTestId('menu-positioner');

				expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
			});

			it('should not render an internal backdrop when `false`', async () => {
				const { user } = await render(MenuWithOutsideButton, { props: { mode, modal: false } });

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				const positioner = screen.getByTestId('menu-positioner');

				expect(positioner.previousElementSibling).toBe(null);
			});
		});

		describe('hover close', () => {
			it('does not close after hovering out of a popup opened without trigger hover', async () => {
				await render(TestMenu, { props: { mode, rootProps: { defaultOpen: true } } });

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				const positioner = screen.getByTestId('menu-positioner');

				fireEvent.mouseEnter(positioner);
				fireEvent.mouseLeave(positioner);

				expect(screen.queryByRole('menu')).not.toBe(null);
			});
		});

		describe('controlled open interactions', () => {
			it('returns focus to the opener when a menu is opened programmatically', async () => {
				const { user } = await render(svelte`
					<script lang="ts">
						let open = $state(false);
					</script>
					<button type="button" onclick={() => (open = true)}>Open menu programmatically</button>
					<Menu.Root {open} triggerId="menu-trigger" onOpenChange={(next) => (open = next)}>
						<Menu.Trigger id="menu-trigger">Menu trigger</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item>Close menu</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`);

				const opener = screen.getByRole('button', { name: 'Open menu programmatically' });
				await user.click(opener);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				await user.click(screen.getByRole('menuitem', { name: 'Close menu' }));

				await waitFor(() => {
					expect(screen.queryByRole('menu')).toBe(null);
				});
				expect(opener).toHaveFocus();
			});

			it('does not close after hovering out of a popup opened externally', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
							let open = $state(false);
						</script>
						<button type="button" onclick={() => (open = true)}>Show</button>
						<TestMenu {mode} rootProps={{ open, onOpenChange: (next: boolean) => (open = next) }} />
					`,
					{ props: { mode } },
				);

				await user.click(screen.getByRole('button', { name: 'Show' }));

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				const positioner = screen.getByTestId('menu-positioner');

				fireEvent.mouseEnter(positioner);
				fireEvent.mouseLeave(positioner);

				expect(screen.queryByRole('menu')).not.toBe(null);
			});

			it('closes after hovering out of a popup opened by its trigger', async () => {
				await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
							let open = $state(false);
						</script>
						<TestMenu
							{mode}
							rootProps={{ open, onOpenChange: (next: boolean) => (open = next), modal: false }}
							triggerProps={{ openOnHover: true, delay: 0 }}
						/>
					`,
					{ props: { mode } },
				);

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				fireEvent.mouseEnter(trigger);
				fireEvent.mouseMove(trigger);

				expect(screen.queryByRole('menu')).not.toBe(null);

				const positioner = screen.getByTestId('menu-positioner');

				fireEvent.mouseEnter(positioner);
				fireEvent.mouseLeave(positioner);

				expect(screen.queryByRole('menu')).toBe(null);
			});
		});

		describe.skipIf(isJSDOM)('scroll locking', () => {
			describe('interaction type tracking (openMethod)', () => {
				it('should not apply scroll lock when opened via touch', async () => {
					await render(TestMenu, { props: { mode, rootProps: { modal: true } } });

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					fireEvent.pointerDown(trigger, { pointerType: 'touch' });
					fireEvent.mouseDown(trigger);

					const menu = await screen.findByRole('menu');

					const doc = menu.ownerDocument;

					expect(isScrollLocked(doc)).toBe(false);
				});

				it('should apply scroll lock when opened via mouse', async () => {
					const { user } = await render(TestMenu, { props: { mode, rootProps: { modal: true } } });

					const trigger = screen.getByRole('button', { name: 'Toggle' });
					const doc = trigger.ownerDocument;

					await user.click(trigger);
					await screen.findByRole('menu');

					expect(isScrollLocked(doc)).toBe(true);
				});
			});

			describe('touch scroll lock', () => {
				const TouchMenu = svelte`
					<script lang="ts">let { positionerStyle } = $props();</script>
					<Menu.Root modal>
						<Menu.Trigger>Open</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner data-testid="positioner" style={positionerStyle}>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`;

				it('should apply scroll lock when a touch-opened popup covers the viewport width', async () => {
					await render(TouchMenu, { props: { positionerStyle: 'width: calc(100vw - 10px)' } });

					const trigger = screen.getByRole('button', { name: 'Open' });

					fireEvent.pointerDown(trigger, { pointerType: 'touch' });
					fireEvent.mouseDown(trigger);

					const menu = await screen.findByRole('menu');
					const doc = menu.ownerDocument;

					await waitFor(() => {
						expect(isScrollLocked(doc)).toBe(true);
					});
				});

				it('should not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
					await render(TouchMenu, { props: { positionerStyle: 'width: 240px' } });

					const trigger = screen.getByRole('button', { name: 'Open' });

					fireEvent.pointerDown(trigger, { pointerType: 'touch' });
					fireEvent.mouseDown(trigger);

					const menu = await screen.findByRole('menu');
					const doc = menu.ownerDocument;

					await act(async () => {
						await new Promise<void>((resolve) => {
							requestAnimationFrame(() => resolve());
						});
					});

					expect(isScrollLocked(doc)).toBe(false);
				});
			});
		});

		describe('prop: actionsRef', () => {
			it('unmounts the menu when the `unmount` method is called', async () => {
				const actionsRef = {
					current: {
						unmount: vi.fn(),
						close: vi.fn(),
					},
				};

				const { user } = await render(TestMenu, {
					props: {
						mode,
						rootProps: {
							actionsRef,
							onOpenChange: (open: boolean, details: { preventUnmountOnClose(): void }) => {
								details.preventUnmountOnClose();
							},
						},
					},
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });
				await act(() => {
					trigger.focus();
				});

				await user.keyboard('{Enter}');

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				await act(async () => {
					await new Promise((resolve) => {
						requestAnimationFrame(resolve);
					});

					actionsRef.current.unmount();
				});

				await waitFor(() => {
					expect(screen.queryByRole('menu')).toBe(null);
				});
			});
		});

		describe('prop: openOnHover', () => {
			it('opens when the trigger is hovered and closes when it is no longer hovered', async () => {
				await render(TestMenu, {
					props: { mode, triggerProps: { openOnHover: true, delay: 0 } },
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await act(async () => {
					trigger.focus();
				});

				enterWithMouse(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				moveMouse(trigger, document.body);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).toBe(null);
				});
			});

			it('opens the submenu on hover with zero delay', async () => {
				await render(TestMenu, {
					props: {
						mode: 'contained',
						rootProps: { defaultOpen: true },
						submenuTriggerProps: { delay: 0 },
					},
				});

				const submenuTrigger = screen.getByTestId('submenu-trigger');

				await userEvent.hover(submenuTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('submenu')).not.toBe(null);
				});
			});

			it('does not clear body pointer-events styles when closing a scoped submenu', async () => {
				await render(TestMenu, {
					props: {
						mode,
						rootProps: { defaultOpen: true },
						submenuTriggerProps: { delay: 0, closeDelay: 0 },
					},
				});

				const submenuTrigger = screen.getByTestId('submenu-trigger');
				await userEvent.hover(submenuTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('submenu')).not.toBe(null);
				});

				const previousBodyPointerEvents = document.body.style.pointerEvents;
				try {
					document.body.style.pointerEvents = 'none';

					const sibling = screen.getByTestId('item-2');
					// Use fireEvent to bypass pointer-events checks during safe-polygon pointer events mutation
					fireEvent.mouseMove(sibling);

					await waitFor(() => {
						expect(screen.queryByTestId('submenu')).toBe(null);
					});

					expect(document.body.style.pointerEvents).toBe('none');
				} finally {
					document.body.style.pointerEvents = previousBodyPointerEvents;
				}
			});

			it('scopes submenu safePolygon pointer events to the parent menu with keepMounted portal', async () => {
				await render(
					svelte`
						<script lang="ts">
							import TestMenu from './fixtures/TestMenu.svelte';
							let { mode } = $props();
						</script>
						<TestMenu {mode} rootProps={{ defaultOpen: true }}>
							{#snippet popupChildren()}
								<Menu.Item data-testid="item-1">Item 1</Menu.Item>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger data-testid="submenu-trigger" delay={0}>
										Item 2
									</Menu.SubmenuTrigger>
									<Menu.Portal keepMounted>
										<Menu.Positioner data-testid="submenu-positioner">
											<Menu.Popup data-testid="submenu">
												<Menu.Item>Item 2.1</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
								<Menu.Item data-testid="item-3">Item 3</Menu.Item>
							{/snippet}
						</TestMenu>
					`,
					{ props: { mode } },
				);

				const submenuTrigger = screen.getByTestId('submenu-trigger');
				await userEvent.hover(submenuTrigger);

				await waitFor(() => {
					expect(screen.getByTestId('submenu')).not.toBe(null);
				});

				const menu = screen.getByTestId('menu');
				const submenuPositioner = screen.getByTestId('submenu-positioner');

				expect(menu.style.pointerEvents).toBe('none');
				expect(submenuPositioner.style.pointerEvents).toBe('auto');
				expect(screen.getByTestId('item-3').style.pointerEvents).toBe('');
			});

			it('should not close when submenu is hovered after root menu is hovered', async () => {
				await render(TestMenu, {
					props: {
						mode,
						triggerProps: { openOnHover: true, delay: 0 },
						submenuTriggerProps: { delay: 0 },
					},
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await act(async () => {
					trigger.focus();
				});

				await userEvent.hover(trigger);

				await waitFor(() => {
					expect(screen.getByTestId('menu')).not.toBe(null);
				});

				const menu = screen.getByTestId('menu');

				await userEvent.hover(menu);

				const submenuTrigger = screen.getByRole('menuitem', { name: 'Item 4' });

				await userEvent.hover(submenuTrigger);

				await waitFor(() => {
					expect(screen.getByTestId('menu')).not.toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByTestId('submenu')).not.toBe(null);
				});

				const submenu = screen.getByTestId('submenu');

				// Use fireEvent to bypass pointer-events checks during safe-polygon pointer events mutation
				fireEvent.mouseMove(menu);
				fireEvent.mouseLeave(menu);
				await userEvent.hover(submenu);

				await waitFor(() => {
					expect(screen.getByTestId('menu')).not.toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByTestId('submenu')).not.toBe(null);
				});
			});

			it('keeps the parent submenu open after a third-level submenu closes due to sibling hover', async () => {
				await render(TestMenu, {
					props: {
						mode: 'contained',
						triggerProps: { openOnHover: true, delay: 0 },
						submenuTriggerProps: { delay: 0 },
					},
				});

				const trigger = screen.getByRole('button', { name: 'Toggle' });

				await act(async () => {
					trigger.focus();
				});

				await userEvent.hover(trigger);

				await waitFor(() => {
					expect(screen.getByTestId('menu')).not.toBe(null);
				});

				// Open first-level submenu
				const level1Trigger = screen.getByRole('menuitem', { name: 'Item 4' });
				await userEvent.hover(level1Trigger);

				await waitFor(() => {
					expect(screen.getByTestId('submenu')).not.toBe(null);
				});

				// Open second-level submenu
				const level2Trigger = screen.getByRole('menuitem', { name: 'Item 4.3' });
				await userEvent.hover(level2Trigger);

				await waitFor(() => {
					expect(screen.getByTestId('nested-submenu')).not.toBe(null);
				});

				// Hover a sibling item in the parent submenu to close the second-level submenu
				const parentSibling = screen.getByRole('menuitem', { name: 'Item 4.2' });
				// Use fireEvent to bypass pointer-events checks during safe-polygon pointer events mutation
				fireEvent.mouseMove(parentSibling);

				await waitFor(() => {
					expect(screen.queryByTestId('nested-submenu')).toBe(null);
				});

				// Now unhover the parent submenu container; it should remain open
				const submenu1 = screen.getByTestId('submenu');
				fireEvent.mouseLeave(submenu1);

				// Parent submenu should still be open
				await waitFor(() => {
					expect(screen.getByTestId('submenu')).not.toBe(null);
				});
			});

			describe('modal behavior', () => {
				const { render: renderFakeTimers, clock } = createRenderer();

				clock.withFakeTimers();

				it('reopens on hover after an impatient click closes via item press', async () => {
					await renderFakeTimers(TestMenu, {
						props: { mode, triggerProps: { openOnHover: true, delay: 100 } },
					});

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

					await clock.tick(100);
					await flushMicrotasks();

					expect(screen.queryByRole('menu')).not.toBe(null);

					await clock.tick(PATIENT_CLICK_THRESHOLD - 1);
					fireEvent.click(trigger);

					await flushMicrotasks();

					fireEvent.click(screen.getByTestId('item-1'));

					await flushMicrotasks();

					expect(screen.queryByRole('menu')).toBe(null);

					// Re-enter with mouse events only. A fresh pointerenter can be
					// missed after the click-driven close, but hover should still work.
					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger, { movementX: 10, movementY: 0 });

					await clock.tick(100);
					await flushMicrotasks();

					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				it('treats hover-opened menus as modal after a click', async () => {
					await renderFakeTimers(svelte`
						<Menu.Root>
							<Menu.Trigger openOnHover delay={0}>Toggle</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner data-testid="positioner">
									<Menu.Popup>
										<Menu.Item>Item 1</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`);

					const trigger = screen.getByRole('button', { name: 'Toggle' });

					fireEvent.mouseEnter(trigger);
					fireEvent.mouseMove(trigger);

					await flushMicrotasks();
					expect(screen.queryByRole('menu')).not.toBe(null);

					const positioner = screen.getByTestId('positioner');
					expect(positioner.previousElementSibling).toBe(null);

					await clock.tick(PATIENT_CLICK_THRESHOLD - 1);
					fireEvent.click(trigger);

					await flushMicrotasks();
					expect(positioner.previousElementSibling).toHaveAttribute('role', 'presentation');
				});
			});
		});

		describe('prop: closeDelay', () => {
			const { render: renderFakeTimers, clock } = createRenderer();

			clock.withFakeTimers();

			it('should close after delay', async () => {
				await renderFakeTimers(TestMenu, {
					props: { mode, triggerProps: { openOnHover: true, delay: 0, closeDelay: 100 } },
				});

				const anchor = screen.getByRole('button');

				fireEvent.mouseEnter(anchor);
				fireEvent.mouseMove(anchor);

				await flushMicrotasks();

				expect(screen.getByText('Item 1')).not.toBe(null);

				fireEvent.mouseLeave(anchor);

				await clock.tick(50);

				expect(screen.getByText('Item 1')).not.toBe(null);

				await clock.tick(50);

				expect(screen.queryByText('Item 1')).toBe(null);
			});

			it('should close submenu after delay when hovering a sibling item', async () => {
				await renderFakeTimers(TestMenu, {
					props: {
						mode,
						triggerProps: { openOnHover: true, delay: 0 },
						submenuTriggerProps: { delay: 0, closeDelay: 100 },
					},
				});

				const trigger = screen.getByRole('button');

				fireEvent.mouseEnter(trigger);
				fireEvent.mouseMove(trigger);

				await flushMicrotasks();

				// Open the submenu by hovering its trigger
				const submenuTrigger = screen.getByRole('menuitem', { name: 'Item 4' });
				fireEvent.mouseEnter(submenuTrigger);
				fireEvent.mouseMove(submenuTrigger);

				await flushMicrotasks();

				expect(screen.queryByTestId('submenu')).not.toBe(null);

				// Hover a sibling item in the parent menu
				const siblingItem = screen.getByRole('menuitem', { name: 'Item 1' });
				fireEvent.mouseMove(siblingItem);

				// Submenu should still be open after partial delay
				await clock.tick(50);
				expect(screen.queryByTestId('submenu')).not.toBe(null);

				// Submenu should close after the full delay
				await clock.tick(50);
				expect(screen.queryByTestId('submenu')).toBe(null);
			});

			it('should not restart closeDelay on repeated mousemove over sibling items', async () => {
				await renderFakeTimers(TestMenu, {
					props: {
						mode,
						triggerProps: { openOnHover: true, delay: 0 },
						submenuTriggerProps: { delay: 0, closeDelay: 100 },
					},
				});

				const trigger = screen.getByRole('button');

				fireEvent.mouseEnter(trigger);
				fireEvent.mouseMove(trigger);

				await flushMicrotasks();

				// Open the submenu by hovering its trigger
				const submenuTrigger = screen.getByRole('menuitem', { name: 'Item 4' });
				fireEvent.mouseEnter(submenuTrigger);
				fireEvent.mouseMove(submenuTrigger);

				await flushMicrotasks();

				expect(screen.queryByTestId('submenu')).not.toBe(null);

				// Hover a sibling item in the parent menu
				const siblingItem = screen.getByRole('menuitem', { name: 'Item 1' });
				fireEvent.mouseMove(siblingItem);

				// Wait 80ms (most of the delay), then move again over the sibling
				await clock.tick(80);
				expect(screen.queryByTestId('submenu')).not.toBe(null);

				// Move again - this should NOT restart the timer
				fireEvent.mouseMove(siblingItem);

				// After 20 more ms (100ms total from first move), the submenu should close
				await clock.tick(20);
				expect(screen.queryByTestId('submenu')).toBe(null);
			});
		});

		//@@NESTED@@
	});

	//@@AFTER_MODES@@
});
