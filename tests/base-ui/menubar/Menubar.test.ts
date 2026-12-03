// Ported from mui/base-ui packages/react/src/menubar/Menubar.test.tsx @ v1.9.0
//
// Svelte shape: `ContainedTriggerMenubar`, `DetachedTriggerMenubar` and
// `MultipleContainedTriggersMenubar` are `fixtures/TestMenubar.svelte` with `mode`. The
// browser-only tests that render through `vitest-browser-react` use our `render` with
// `userEvent` from `vitest/browser`; our renderer cleans up after each test.
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { Menubar } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	isScrollLocked,
	pressWithTouch,
	resetBrowserPointer,
	screen,
	svelte,
	wait,
	waitFor,
} from '../../utils/index.js';
import TestMenubar from './fixtures/TestMenubar.svelte';

describe('<Menubar />', () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	describeConformance(Menubar, () => ({
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menubar><Part {...partProps} bind:ref /></Menubar>
		`,
		refInstanceof: window.HTMLDivElement,
	}));

	it('throws when the menubar context is missing', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<script lang="ts">
						import { useMenubarContext } from '../../../src/base/react/menubar/MenubarContext.svelte.js';
						useMenubarContext();
					</script>
				`),
			).rejects.toThrow(
				'Base UI: MenubarContext is missing. Menubar parts must be placed within <Menubar>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('ignores a delayed touch click immediately after focus opens another menu', async () => {
		const { user } = await render(TestMenubar);

		await user.click(screen.getByTestId('file-trigger'));
		await screen.findByTestId('file-menu');

		const editTrigger = screen.getByTestId('edit-trigger');

		// The focus-open below starts a 300ms wall-clock cooldown during which touch clicks
		// are ignored. Freeze timers so the cooldown cannot expire before the first click
		// on a loaded machine, and advance past its expiry explicitly.
		vi.useFakeTimers();
		try {
			await act(async () => {
				editTrigger.focus();
			});
			screen.getByTestId('edit-menu');

			fireEvent(
				editTrigger,
				new PointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'touch' }),
			);
			expect(screen.queryByTestId('edit-menu')).not.toBe(null);

			await act(async () => {
				vi.advanceTimersByTime(310);
			});
		} finally {
			vi.useRealTimers();
		}

		fireEvent(
			editTrigger,
			new PointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'touch' }),
		);

		await waitFor(() => {
			expect(screen.queryByTestId('edit-menu')).toBe(null);
		});
	});

	it('closes on a touch item click immediately after focus opens another menu', async () => {
		const { user } = await render(TestMenubar);

		await user.click(screen.getByTestId('file-trigger'));
		await screen.findByTestId('file-menu');

		// Freeze timers so the 300ms touch-click cooldown started by the focus-open is still
		// active when the item is clicked.
		vi.useFakeTimers();
		try {
			await act(async () => {
				screen.getByTestId('edit-trigger').focus();
			});

			fireEvent(
				screen.getByTestId('edit-item-1'),
				new PointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'touch' }),
			);
		} finally {
			vi.useRealTimers();
		}

		await waitFor(() => {
			expect(screen.queryByTestId('edit-menu')).toBe(null);
		});
	});

	it('keeps focus on an outside target when a triggerless menubar menu closes', async () => {
		const { user } = await render(svelte`
			<script lang="ts">
				let open = $state(true);
			</script>
			<button data-testid="outside" type="button">Outside</button>
			<Menubar>
				<Menu.Root {open} onOpenChange={(next: boolean) => (open = next)}>
					<Menu.Portal keepMounted>
						<Menu.Positioner>
							<Menu.Popup data-testid="triggerless-menu">
								<Menu.Item>Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menubar>
		`);
		const outside = screen.getByTestId('outside');

		await user.click(outside);

		await waitFor(() => {
			expect(screen.getByTestId('triggerless-menu')).not.toHaveAttribute('data-open');
		});
		expect(outside).toHaveFocus();
	});

	// All these tests run for contained, detached and multiple contained triggers.
	// The rendered menubar has the same structure in most cases.
	describe.for([
		{ name: 'contained triggers', mode: 'contained' },
		{ name: 'detached triggers', mode: 'detached' },
		{ name: 'multiple contained triggers', mode: 'multiple' },
	] as const)('when using $name', ({ mode }) => {
		describe.skipIf(isJSDOM)('click interactions', () => {
			it('should open the menu after clicking on its trigger and close it when clicking again', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				const fileTrigger = screen.getByTestId('file-trigger');

				await user.click(fileTrigger, { delay: 30 });
				await screen.findByTestId('file-menu');

				// Click again to close the menu
				await user.click(fileTrigger, { delay: 30 });
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).toBe(null);
				});
			});
		});

		describe.skipIf(isJSDOM)('hover behavior', async () => {
			it('should not open submenus on hover when no submenu is already open', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				const fileTrigger = screen.getByTestId('file-trigger');

				await user.hover(fileTrigger);

				// The file menu should not be open because no submenu is already open
				expect(screen.queryByTestId('file-menu')).toBe(null);
			});

			it('should open submenus on hover when another submenu is already open', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				// First click to open the file menu
				const fileTrigger = screen.getByTestId('file-trigger');
				await user.click(fileTrigger);

				await screen.findByTestId('file-menu');
				await waitFor(() => {
					expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
				});

				// Now hover over the edit trigger, it should open because a submenu is already open
				const editTrigger = screen.queryByTestId('edit-trigger');
				expect(editTrigger).not.toBe(null);

				await user.hover(editTrigger!);

				await waitFor(() => {
					expect(screen.queryByTestId('edit-menu')).not.toBe(null);
				});

				// The file menu should now be closed
				expect(screen.queryByTestId('file-menu')).toBe(null);

				// Continue hovering to the view trigger
				const viewTrigger = screen.getByTestId('view-trigger');
				await user.hover(viewTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('view-menu')).not.toBe(null);
				});

				// The edit menu should now be closed
				expect(screen.queryByTestId('edit-menu')).toBe(null);
			});

			it('should open nested submenus on hover when parent menu is open', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				// First click to open the file menu
				const fileTrigger = screen.getByTestId('file-trigger');
				await user.click(fileTrigger);

				await waitFor(() => {
					expect(screen.getByTestId('file-menu')).not.toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
				});

				await wait(50);

				// Now hover over the share submenu trigger
				const shareTrigger = await screen.findByTestId('share-trigger');
				await user.hover(shareTrigger);

				// The share submenu should open
				await waitFor(() => {
					expect(screen.queryByTestId('share-menu')).not.toBe(null);
				});
			});

			it('should open another menu on hover when a nested submenu is open', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				// First click to open the file menu
				const fileTrigger = screen.getByTestId('file-trigger');
				await user.click(fileTrigger);

				await waitFor(() => {
					expect(screen.getByTestId('file-menu')).not.toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
				});

				// Now hover over the share submenu trigger
				const shareTrigger = await screen.findByTestId('share-trigger');
				await user.hover(shareTrigger);

				// The share submenu should open
				await waitFor(() => {
					expect(screen.queryByTestId('share-menu')).not.toBe(null);
				});

				// Hover over the first item in the share submenu
				await user.hover(screen.getByTestId('share-item-1'));

				// Now hover over the edit menubar trigger
				const editTrigger = screen.getByTestId('edit-trigger');
				await user.hover(editTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('edit-menu')).not.toBe(null);
				});

				expect(screen.queryByTestId('file-menu')).toBe(null);
				expect(screen.queryByTestId('share-menu')).toBe(null);
			});
		});

		describe('focus behavior', () => {
			it('focuses a menubar item without immediately opening the menu', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });

				await user.tab();

				const fileTrigger = screen.getByTestId('file-trigger');
				await waitFor(() => {
					expect(fileTrigger).toHaveFocus();
				});
				expect(screen.queryByTestId('file-menu')).toBe(null);

				await wait(50);

				await user.keyboard('{Enter}');
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});
			});
		});

		describe.skipIf(isJSDOM)('closeOnClick on nested items behavior', () => {
			it('should respect closeOnClick on nested items when the menu was opened on click', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				const viewTrigger = screen.getByTestId('view-trigger');

				await user.click(viewTrigger, { delay: 30 });
				await screen.findByTestId('view-menu');

				const layoutTrigger = screen.getByTestId('layout-trigger');
				await user.hover(layoutTrigger);

				await screen.findByTestId('layout-menu');

				const layoutItem2 = screen.getByTestId('layout-item-2');
				await user.click(layoutItem2, { delay: 30 });

				// The layout menu should not close after clicking an item
				await waitFor(() => {
					expect(screen.queryByTestId('layout-menu')).not.toBe(null);
				});
			});

			// https://github.com/mui/base-ui/issues/2092
			it('should respect closeOnClick on nested items when the menu was opened on hover', async () => {
				const { userEvent: user } = await import('vitest/browser');

				await render(TestMenubar, { props: { mode } });

				const fileTrigger = screen.getByTestId('file-trigger');
				const viewTrigger = screen.getByTestId('view-trigger');

				await user.click(fileTrigger, { delay: 30 });
				await screen.findByTestId('file-menu');

				await user.hover(viewTrigger);
				await screen.findByTestId('view-menu');

				const layoutTrigger = screen.getByTestId('layout-trigger');
				await user.hover(layoutTrigger);

				await screen.findByTestId('layout-menu');

				const layoutItem2 = screen.getByTestId('layout-item-2');
				await user.click(layoutItem2, { delay: 30 });

				// The layout menu should not close after clicking an item
				await waitFor(() => {
					expect(screen.queryByTestId('layout-menu')).not.toBe(null);
				});
			});
		});

		describe('keyboard interactions', () => {
			it('should navigate between menubar items with arrow keys', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });

				const fileTrigger = screen.getByTestId('file-trigger');
				const editTrigger = screen.getByTestId('edit-trigger');

				// First focus the file trigger
				await act(async () => {
					fileTrigger.focus();
				});

				// Check that file trigger has focus
				await waitFor(() => {
					expect(fileTrigger).toHaveFocus();
				});

				// Use arrow right to navigate to edit trigger
				await user.keyboard('{ArrowRight}');

				// Wait for the edit trigger to get focus
				await waitFor(() => {
					expect(editTrigger).toHaveFocus();
				});
			});

			it('moves focus to the first and last triggers with Home and End', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });

				const fileTrigger = screen.getByTestId('file-trigger');
				const viewTrigger = screen.getByTestId('view-trigger');

				await act(async () => {
					fileTrigger.focus();
				});

				await user.keyboard('{End}');
				await waitFor(() => {
					expect(viewTrigger).toHaveFocus();
				});

				await user.keyboard('{Home}');
				await waitFor(() => {
					expect(fileTrigger).toHaveFocus();
				});
			});

			it('should open the menu with Space key', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });
				const fileTrigger = screen.getByTestId('file-trigger');

				// Focus the file trigger
				await act(async () => {
					fileTrigger.focus();
				});

				// Press Space key to open menu
				await user.keyboard(' ');

				// Menu should be open
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});
			});

			it('should navigate within the menu using arrow keys', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });
				const fileTrigger = screen.getByTestId('file-trigger');

				// Focus and open file menu
				await act(async () => {
					fileTrigger.focus();
				});
				await user.keyboard('{Enter}');

				// File menu should be open
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});

				// First item should be focused automatically
				const firstItem = screen.getByTestId('file-item-1');
				await waitFor(() => {
					expect(firstItem).toHaveFocus();
				});

				// Navigate down to second item
				await user.keyboard('{ArrowDown}');
				const secondItem = screen.getByTestId('file-item-2');
				await waitFor(() => {
					expect(secondItem).toHaveFocus();
				});

				// Navigate down to submenu trigger
				await user.keyboard('{ArrowDown}');
				const shareTrigger = screen.getByTestId('share-trigger');
				await waitFor(() => {
					expect(shareTrigger).toHaveFocus();
				});
			});

			it('should open the submenu with right arrow key', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });
				const fileTrigger = screen.getByTestId('file-trigger');

				// Focus and open file menu
				await act(async () => {
					fileTrigger.focus();
				});
				await user.keyboard('{Enter}');
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});

				await waitFor(() => {
					expect(screen.getByTestId('file-item-1')).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(screen.getByTestId('file-item-2')).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(screen.getByTestId('share-trigger')).toHaveFocus();
				});

				// Arrow right should open submenu
				await user.keyboard('{ArrowRight}');

				// Share submenu should be open
				await waitFor(() => {
					expect(screen.queryByTestId('share-menu')).not.toBe(null);
				});

				// First submenu item should be focused
				const submenuItem = screen.getByTestId('share-item-1');
				await waitFor(() => {
					expect(submenuItem).toHaveFocus();
				});
			});

			it.skipIf(isJSDOM)('should close the menu with Escape key', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });
				const fileTrigger = screen.getByTestId('file-trigger');

				// Focus and open file menu
				await act(async () => {
					fileTrigger.focus();
				});

				await user.keyboard('{Enter}');

				// Menu should be open
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});

				// Press Escape to close
				await user.keyboard('{Escape}');

				// Menu should be closed
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).toBe(null);
				});
			});

			it('should close submenu with left arrow key and return focus to submenu trigger', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });
				const fileTrigger = screen.getByTestId('file-trigger');

				// Focus and open file menu
				await act(async () => {
					fileTrigger.focus();
				});
				await user.keyboard('{Enter}');
				await waitFor(() => {
					expect(screen.getByTestId('file-item-1')).toHaveFocus();
				});

				// Navigate to submenu trigger
				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(screen.getByTestId('file-item-2')).toHaveFocus();
				});

				await user.keyboard('{ArrowDown}');

				const shareTrigger = screen.getByTestId('share-trigger');
				await waitFor(() => {
					expect(shareTrigger).toHaveFocus();
				});

				// Open submenu
				await user.keyboard('{ArrowRight}');
				await waitFor(() => {
					expect(screen.queryByTestId('share-menu')).not.toBe(null);
				});
				// The submenu focuses its first item a frame after opening.
				await waitFor(() => {
					expect(screen.getByTestId('share-item-1')).toHaveFocus();
				});

				// Close submenu with left arrow
				await user.keyboard('{ArrowLeft}');

				// Submenu should be closed
				await waitFor(() => {
					expect(screen.queryByTestId('share-menu')).toBe(null);
				});

				// Focus should return to submenu trigger
				expect(shareTrigger).toHaveFocus();
			});

			it.skipIf(!isJSDOM)(
				'closes open submenus when navigating to the next menubar item with ArrowRight',
				async () => {
					const rootOnOpenChange = vi.fn();
					const submenuOnOpenChange = vi.fn();
					const nextOnOpenChange = vi.fn();

					const { user } = await render(
						svelte`
							<script lang="ts">
								let { rootOnOpenChange, submenuOnOpenChange, nextOnOpenChange } = $props();
							</script>
							<Menubar>
								<Menu.Root onOpenChange={rootOnOpenChange}>
									<Menu.Trigger data-testid="menubar-file-trigger">File</Menu.Trigger>
									<Menu.Portal>
										<Menu.Positioner data-testid="menubar-file-menu">
											<Menu.Popup>
												<Menu.Item data-testid="menubar-file-item">Item 1</Menu.Item>
												<Menu.SubmenuRoot onOpenChange={submenuOnOpenChange}>
													<Menu.SubmenuTrigger data-testid="menubar-submenu-trigger">
														Share
													</Menu.SubmenuTrigger>
													<Menu.Portal>
														<Menu.Positioner data-testid="menubar-submenu-menu">
															<Menu.Popup>
																<Menu.Item data-testid="menubar-submenu-item">Email</Menu.Item>
															</Menu.Popup>
														</Menu.Positioner>
													</Menu.Portal>
												</Menu.SubmenuRoot>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
								<Menu.Root onOpenChange={nextOnOpenChange}>
									<Menu.Trigger data-testid="menubar-next-trigger">Edit</Menu.Trigger>
									<Menu.Portal>
										<Menu.Positioner data-testid="menubar-next-menu">
											<Menu.Popup>
												<Menu.Item>Edit Item</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
							</Menubar>
						`,
						{ props: { rootOnOpenChange, submenuOnOpenChange, nextOnOpenChange } },
					);
					const fileTrigger = screen.getByTestId('menubar-file-trigger');

					await act(async () => {
						fileTrigger.focus();
					});
					await user.keyboard('{Enter}');
					await screen.findByTestId('menubar-file-menu');

					await waitFor(() => {
						expect(screen.getByTestId('menubar-file-item')).toHaveFocus();
					});

					await user.keyboard('{ArrowDown}');
					const submenuTrigger = screen.getByTestId('menubar-submenu-trigger');
					await waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await user.keyboard('{ArrowRight}');
					await screen.findByTestId('menubar-submenu-menu');

					await waitFor(() => {
						expect(screen.getByTestId('menubar-submenu-item')).toHaveFocus();
					});

					await user.keyboard('{ArrowRight}');

					await screen.findByTestId('menubar-next-menu');

					await waitFor(() => {
						expect(screen.queryByTestId('menubar-submenu-menu')).toBe(null);
					});

					await waitFor(() => {
						expect(screen.queryByTestId('menubar-file-menu')).toBe(null);
					});

					expect(submenuOnOpenChange.mock.lastCall?.[0]).toBe(false);
					expect(rootOnOpenChange.mock.lastCall?.[0]).toBe(false);
					expect(nextOnOpenChange.mock.lastCall?.[0]).toBe(true);
				},
			);

			// Doesn't work in headless mode.
			it.skipIf(!isJSDOM)(
				'should navigate between menus using left/right arrow keys when menus are open',
				async () => {
					const { user } = await render(TestMenubar, { props: { mode } });
					const fileTrigger = screen.getByTestId('file-trigger');

					// Focus and open file menu
					await act(async () => {
						fileTrigger.focus();
					});
					await user.keyboard('{Enter}');

					// File menu should be open
					await waitFor(() => {
						expect(screen.queryByTestId('file-menu')).not.toBe(null);
					});

					// Navigate right to edit menu
					await user.keyboard('{ArrowRight}');

					// File menu should close, edit menu should open
					await waitFor(() => {
						expect(screen.queryByTestId('file-menu')).toBe(null);
					});
					await waitFor(() => {
						expect(screen.queryByTestId('edit-menu')).not.toBe(null);
					});
				},
			);
		});

		describe.skipIf(!isJSDOM)('mixed mouse and keyboard interactions', () => {
			it('should allow keyboard navigation after opening a menu with mouse click', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });

				// Open the menu with a mouse click
				const fileTrigger = screen.getByTestId('file-trigger');
				await user.click(fileTrigger);

				// Menu should be open
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});

				// Navigate with keyboard
				await user.keyboard('{ArrowDown}');
				const firstItem = screen.getByTestId('file-item-1');
				await waitFor(() => {
					expect(firstItem).toHaveFocus();
				});

				// Continue navigation
				await user.keyboard('{ArrowDown}');
				const secondItem = screen.getByTestId('file-item-2');
				await waitFor(() => {
					expect(secondItem).toHaveFocus();
				});
			});

			it('should allow clicking a menu trigger then navigating to another menu with keyboard', async () => {
				const { user } = await render(TestMenubar, { props: { mode } });

				// Open the file menu with a mouse click
				const fileTrigger = screen.getByTestId('file-trigger');
				await user.click(fileTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});

				// Navigate to edit menu with keyboard
				await user.keyboard('{ArrowRight}');

				// File menu should close, edit menu should open
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).toBe(null);
				});
				await waitFor(() => {
					expect(screen.queryByTestId('edit-menu')).not.toBe(null);
				});
			});
		});

		describe.skipIf(!isJSDOM)('touch interactions', () => {
			it('closes the entire tree on a single outside press after opening a submenu', async () => {
				await render(
					svelte`
						<script lang="ts">let { TestMenubar, mode } = $props();</script>
						<div>
							<TestMenubar {mode} />
							<button data-testid="outside">Outside</button>
						</div>
					`,
					{ props: { TestMenubar, mode } },
				);

				const fileTrigger = screen.getByTestId('file-trigger');

				pressWithTouch(fileTrigger);

				await screen.findByTestId('file-menu');

				const shareTrigger = await screen.findByTestId('share-trigger');
				pressWithTouch(shareTrigger);

				await screen.findByTestId('share-menu');

				const outside = screen.getByTestId('outside');
				pressWithTouch(outside);

				// The submenu lives inside the file menu, so it is gone once the file menu closes.
				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).toBe(null);
				});
				expect(screen.queryByTestId('share-menu')).toBe(null);
			});
		});

		describe.skipIf(isJSDOM)('scroll locking', () => {
			it('applies scroll lock when a touch-opened submenu covers the viewport width', async () => {
				await render(
					svelte`
						<Menubar modal style="display: flex">
							<Menu.Root>
								<Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner data-testid="file-menu" style="width: calc(100vw - 10px)">
										<Menu.Popup>
											<Menu.Item>Open</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						</Menubar>
					`,
				);

				const trigger = screen.getByTestId('file-trigger');

				pressWithTouch(trigger);

				const menu = await screen.findByRole('menu');
				const doc = menu.ownerDocument;

				await waitFor(() => {
					expect(isScrollLocked(doc)).toBe(true);
				});
			});

			it('does not apply scroll lock when a touch-opened submenu is narrower than the viewport', async () => {
				await render(
					svelte`
						<Menubar modal style="display: flex">
							<Menu.Root>
								<Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner data-testid="file-menu" style="width: 240px">
										<Menu.Popup>
											<Menu.Item>Open</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						</Menubar>
					`,
				);

				const trigger = screen.getByTestId('file-trigger');

				pressWithTouch(trigger);

				const menu = await screen.findByRole('menu');
				const doc = menu.ownerDocument;

				expect(isScrollLocked(doc)).toBe(false);
			});

			it('updates scroll lock when handing off between top-level touch-opened menus', async () => {
				await render(
					svelte`
						<Menubar modal style="display: flex">
							<Menu.Root>
								<Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner data-testid="file-menu" style="width: calc(100vw - 10px)">
										<Menu.Popup>
											<Menu.Item>Open</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
							<Menu.Root>
								<Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner data-testid="edit-menu" style="width: 240px">
										<Menu.Popup>
											<Menu.Item>Copy</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						</Menubar>
					`,
				);

				const fileTrigger = screen.getByTestId('file-trigger');
				const editTrigger = screen.getByTestId('edit-trigger');
				const doc = fileTrigger.ownerDocument;

				pressWithTouch(fileTrigger);

				await screen.findByTestId('file-menu');

				await waitFor(() => {
					expect(isScrollLocked(doc)).toBe(true);
				});

				pressWithTouch(editTrigger);

				await screen.findByTestId('edit-menu');

				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).toBe(null);
				});

				await waitFor(() => {
					expect(isScrollLocked(doc)).toBe(false);
				});
			});
		});

		describe.skipIf(!isJSDOM)('prop: loopFocus', () => {
			describe('when loopFocus == true', () => {
				it('should loop around to the first item after the last one', async () => {
					const { user } = await render(TestMenubar, { props: { mode, loopFocus: true } });

					const firstItem = screen.getByTestId('file-trigger');
					await act(async () => {
						firstItem.focus();
					});

					await user.keyboard('{ArrowRight}');
					await user.keyboard('{ArrowRight}');

					const lastItem = screen.getByTestId('view-trigger');
					expect(lastItem).toHaveFocus();

					await user.keyboard('{ArrowRight}');
					expect(firstItem).toHaveFocus();
				});

				it('should loop around to the last item after the first one', async () => {
					const { user } = await render(TestMenubar, { props: { mode, loopFocus: true } });

					const fileTrigger = screen.getByTestId('file-trigger');
					await act(async () => {
						fileTrigger.focus();
					});

					await waitFor(() => {
						expect(fileTrigger).toHaveFocus();
					});

					await user.keyboard('{ArrowLeft}');
					const lastItem = screen.getByTestId('view-trigger');
					await waitFor(() => {
						expect(lastItem).toHaveFocus();
					});
				});
			});

			describe('when loopFocus == false', () => {
				it('should stay on the last item when navigating beyond it', async () => {
					const { user } = await render(TestMenubar, { props: { mode, loopFocus: false } });

					const fileTrigger = screen.getByTestId('file-trigger');
					await act(async () => {
						fileTrigger.focus();
					});

					await user.keyboard('{ArrowRight}');
					await waitFor(() => {
						expect(screen.queryByTestId('edit-trigger')).not.toBe(null);
					});

					await user.keyboard('{ArrowRight}');

					const lastItem = screen.getByTestId('view-trigger');
					await waitFor(() => {
						expect(lastItem).toHaveFocus();
					});

					await user.keyboard('{ArrowRight}');
					await waitFor(() => {
						expect(lastItem).toHaveFocus();
					});
				});

				it('should stay on the first item when navigating before it', async () => {
					const { user } = await render(TestMenubar, { props: { mode, loopFocus: false } });

					const firstItem = screen.getByTestId('file-trigger');
					await act(async () => {
						firstItem.focus();
					});

					await user.keyboard('{ArrowLeft}');
					expect(firstItem).toHaveFocus();
				});
			});
		});

		describe('prop: disabled', () => {
			it('disables child menus when menubar is disabled', async () => {
				const { user } = await render(TestMenubar, { props: { mode, disabled: true } });

				const fileTrigger = screen.getByTestId('file-trigger');

				// Trigger should be disabled
				expect(fileTrigger).toHaveAttribute('disabled');

				// It should not be reachable via Tab
				await user.tab();
				expect(fileTrigger).not.toHaveFocus();
				expect(document.body).toHaveFocus();

				// Clicking should not open the menu
				await user.click(fileTrigger);
				expect(screen.queryByTestId('file-menu')).toBe(null);
			});
		});

		it.skipIf(isJSDOM)(
			'correctly opens new menu on hover after clicking on its trigger and entering from hover (#2222)',
			async () => {
				const { userEvent: user } = await import('vitest/browser');
				await render(TestMenubar, { props: { mode } });

				const fileTrigger = screen.getByTestId('file-trigger');
				const editTrigger = screen.getByTestId('edit-trigger');
				await user.click(fileTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
				});

				await user.hover(editTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('edit-menu')).not.toBe(null);
				});

				await user.click(editTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('edit-menu')).toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByRole('menubar')).not.toHaveAttribute('data-has-submenu-open');
				});

				await user.click(fileTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('file-menu')).not.toBe(null);
				});
				await waitFor(() => {
					expect(screen.getByRole('menubar')).toHaveAttribute('data-has-submenu-open');
				});

				await user.hover(editTrigger);

				await waitFor(() => {
					expect(screen.queryByTestId('edit-menu')).not.toBe(null);
				});
			},
		);

		describe('role', () => {
			it('sets role="menubar" on the root element', async () => {
				await render(TestMenubar, { props: { mode } });
				expect(screen.queryByRole('menubar')).not.toBe(null);
			});

			it('sets aria-orientation on the root element', async () => {
				await render(svelte`<Menubar orientation="vertical" />`);
				expect(screen.getByRole('menubar')).toHaveAttribute('aria-orientation', 'vertical');
			});

			it('moves between triggers with the main-axis arrow keys when vertical', async () => {
				const { user } = await render(
					svelte`
						<Menubar orientation="vertical">
							<Menu.Root>
								<Menu.Trigger data-testid="first-trigger">File</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Item>New</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
							<Menu.Root>
								<Menu.Trigger data-testid="second-trigger">Edit</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Item>Undo</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						</Menubar>
					`,
				);

				const firstTrigger = screen.getByTestId('first-trigger');
				await act(async () => {
					firstTrigger.focus();
				});

				await user.keyboard('[ArrowDown]');

				expect(screen.getByTestId('second-trigger')).toHaveFocus();
				expect(screen.queryByRole('menu')).toBe(null);
			});

			it.each([
				{ direction: 'ltr', openKey: 'ArrowRight', oppositeKey: 'ArrowLeft' },
				{ direction: 'rtl', openKey: 'ArrowLeft', oppositeKey: 'ArrowRight' },
			] as const)(
				'opens a menu of a vertical $direction menubar with $openKey',
				async ({ direction, openKey, oppositeKey }) => {
					const { user } = await render(
						svelte`
							<script lang="ts">let { direction } = $props();</script>
							<DirectionProvider {direction}>
								<Menubar orientation="vertical">
									<Menu.Root>
										<Menu.Trigger data-testid="first-trigger">File</Menu.Trigger>
										<Menu.Portal>
											<Menu.Positioner>
												<Menu.Popup>
													<Menu.Item>New</Menu.Item>
												</Menu.Popup>
											</Menu.Positioner>
										</Menu.Portal>
									</Menu.Root>
								</Menubar>
							</DirectionProvider>
						`,
						{ props: { direction } },
					);

					const firstTrigger = screen.getByTestId('first-trigger');
					await act(async () => {
						firstTrigger.focus();
					});

					await user.keyboard(`[${oppositeKey}]`);
					expect(screen.queryByRole('menu')).toBe(null);

					await user.keyboard(`[${openKey}]`);

					await screen.findByRole('menu');
				},
			);

			it('sets role="menuitem" on menu triggers', async () => {
				await render(TestMenubar, { props: { mode } });
				const menuItems = screen.getAllByRole('menuitem');
				expect(menuItems).toHaveLength(3);
			});
		});
	});

	it('renders contained top-level portal ownership as an allowed menubar child', async () => {
		const { user } = await render(TestMenubar, { props: { mode: 'contained' } });

		await user.click(screen.getByTestId('file-trigger'));

		const fileMenu = await screen.findByTestId('file-menu');
		const fileMenuPortal = fileMenu.closest('[data-base-ui-portal]');
		const fileMenuPortalId = fileMenuPortal?.id ?? '';
		const owner = screen.getByRole('menubar').querySelector('span[aria-owns]');

		expect(fileMenuPortalId).not.toBe('');
		expect(owner).toHaveAttribute('role', 'group');
		expect(owner).not.toHaveAttribute('aria-hidden');
		expect(owner).toHaveAttribute('aria-owns', fileMenuPortalId);
	});

	it('renders detached top-level portal ownership without an accessibility role', async () => {
		const { user } = await render(TestMenubar, { props: { mode: 'detached' } });

		await user.click(screen.getByTestId('file-trigger'));

		const fileMenu = await screen.findByTestId('file-menu');
		const fileMenuPortal = fileMenu.closest('[data-base-ui-portal]');
		const fileMenuPortalId = fileMenuPortal?.id ?? '';
		const owner = fileMenu.ownerDocument.querySelector('span[aria-owns]');

		expect(fileMenuPortalId).not.toBe('');
		expect(owner).toHaveAttribute('aria-owns', fileMenuPortalId);
		// The portal renders outside the menubar, so the `group` workaround would only add a stray
		// accessible group.
		expect(screen.getByRole('menubar')).not.toContainElement(owner as HTMLElement | null);
		expect(owner).not.toHaveAttribute('role');
	});

	describe('disabled state', () => {
		it('keeps the menubar reachable when the first trigger is disabled', async () => {
			const { user } = await render(svelte`
				<Menubar style="display: flex">
					<Menu.Root>
						<Menu.Trigger disabled data-testid="file-trigger">File</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item>Open</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<Menu.Root>
						<Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item>Copy</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</Menubar>
			`);

			const fileTrigger = screen.getByTestId('file-trigger');
			const editTrigger = screen.getByTestId('edit-trigger');

			expect(fileTrigger).toHaveAttribute('disabled');
			expect(fileTrigger).toHaveAttribute('tabindex', '-1');
			expect(editTrigger).toHaveAttribute('tabindex', '0');

			// The disabled first trigger must not swallow the only tab stop.
			await user.tab();
			expect(editTrigger).toHaveFocus();
		});

		it('disables menu items while the menubar is disabled', async () => {
			const handleClick = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { handleClick } = $props();</script>
					<Menubar disabled>
						<Menu.Root open>
							<Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.Item data-testid="file-item" onclick={handleClick}>Open</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</Menubar>
				`,
				{ props: { handleClick } },
			);

			const item = screen.getByTestId('file-item');
			expect(item).toHaveAttribute('aria-disabled', 'true');

			await user.click(item);
			expect(handleClick).not.toHaveBeenCalled();
		});
	});
});

describe('filterable menubar menus', () => {
	const { render } = createRenderer();

	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	it.each(['horizontal', 'vertical'] as const)(
		'preserves %s trigger navigation',
		async (orientation) => {
			const { user } = await render(
				svelte`
					<script lang="ts">let { orientation } = $props();</script>
					<Menubar {orientation}>
						<Menu.FilterProvider>
							<Menu.Root>
								<Menu.Trigger>File</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Input aria-label="Filter file actions" />
											<Menu.List>
												<Menu.Item>New file</Menu.Item>
												<Menu.Item>Open file</Menu.Item>
											</Menu.List>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						</Menu.FilterProvider>
						<Menu.Root>
							<Menu.Trigger>Edit</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.Item>Copy</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</Menubar>
				`,
				{ props: { orientation } },
			);
			const file = screen.getByRole('menuitem', { name: 'File' });
			const edit = screen.getByRole('menuitem', { name: 'Edit' });
			const nextKey = orientation === 'vertical' ? '[ArrowDown]' : '[ArrowRight]';
			const openKey = orientation === 'vertical' ? '[ArrowRight]' : '[ArrowDown]';
			await act(async () => file.focus());
			await user.keyboard(nextKey);
			await waitFor(() => expect(edit).toHaveFocus());
			expect(screen.queryByRole('searchbox')).toBe(null);

			await act(async () => file.focus());
			await user.keyboard(openKey);
			const input = await screen.findByRole('searchbox');
			await waitFor(() => expect(input).toHaveFocus());
			expect(screen.getByRole('menuitem', { name: 'New file' })).toHaveAttribute(
				'data-highlighted',
			);
		},
	);
});
