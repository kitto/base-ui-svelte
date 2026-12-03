// Ported from mui/base-ui packages/react/src/menu/checkbox-item/MenuCheckboxItem.test.tsx @ v1.9.0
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

describe('<Menu.CheckboxItem />', () => {
	const { render, clock } = createRenderer({
		clockOptions: {
			shouldAdvanceTime: true,
		},
	});

	clock.withFakeTimers();

	describeConformance(Menu.CheckboxItem, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open><Part {...partProps} bind:ref /></Menu.Root>
		`,
	}));

	it('perf: does not rerender menu items unnecessarily', async ({ skip }) => {
		if (isJSDOM) {
			skip();
		}

		const renderItem1Spy = vi.fn();
		const renderItem2Spy = vi.fn();
		const renderItem3Spy = vi.fn();
		const renderItem4Spy = vi.fn();

		// Svelte: `LoggingRoot` becomes a render snippet that logs each time the props it receives
		// change, which is when React would rerender it. `{@const}` is lazy, so the element reads it.
		await render(
			svelte`
				<script lang="ts">let { spies } = $props();</script>
				{#snippet loggingRoot({ children, ...props }: Record<string, any>, spy: (props: unknown) => void)}
					{@const logged = spy(props)}
					<li {...props} data-logged={logged}>{@render children?.()}</li>
				{/snippet}
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem id="item-1">
									{#snippet render(props)}{@render loggingRoot(props, spies[0])}{/snippet}
									1
								</Menu.CheckboxItem>
								<Menu.CheckboxItem id="item-2">
									{#snippet render(props)}{@render loggingRoot(props, spies[1])}{/snippet}
									2
								</Menu.CheckboxItem>
								<Menu.CheckboxItem id="item-3">
									{#snippet render(props)}{@render loggingRoot(props, spies[2])}{/snippet}
									3
								</Menu.CheckboxItem>
								<Menu.CheckboxItem id="item-4">
									{#snippet render(props)}{@render loggingRoot(props, spies[3])}{/snippet}
									4
								</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { spies: [renderItem1Spy, renderItem2Spy, renderItem3Spy, renderItem4Spy] } },
		);

		const menuItems = screen.getAllByRole('menuitemcheckbox');
		await act(async () => {
			menuItems[0]!.focus();
		});

		renderItem1Spy.mockClear();
		renderItem2Spy.mockClear();
		renderItem3Spy.mockClear();
		renderItem4Spy.mockClear();

		expect(renderItem1Spy.mock.calls.length).toBe(0);

		fireEvent.keyDown(menuItems[0]!, { key: 'ArrowDown' }); // highlights '2'

		// Svelte has no strict mode double render, so each rerender is one spy call (React expects 2).
		await waitFor(
			() => {
				expect(renderItem1Spy.mock.calls.length).toBe(1); // '1' rerenders as it loses highlight
			},
			{ timeout: 1000 },
		);

		await waitFor(
			() => {
				expect(renderItem2Spy.mock.calls.length).toBe(1); // '2' rerenders as it receives highlight
			},
			{ timeout: 1000 },
		);

		// neither the highlighted nor the selected state of these options changed,
		// so they don't need to rerender:
		expect(renderItem3Spy.mock.calls.length).toBe(0);
		expect(renderItem4Spy.mock.calls.length).toBe(0);
	});

	describe('state management', () => {
		it.each([
			{ checked: true, ariaChecked: 'true', dataState: 'checked' },
			{ checked: false, ariaChecked: 'false', dataState: 'unchecked' },
		])(
			'adds the state and ARIA attributes when checked=$checked',
			async ({ checked, ariaChecked, dataState }) => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { checked } = $props();</script>
						<Menu.Root>
							<Menu.Trigger>Open</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.CheckboxItem {checked}>Item</Menu.CheckboxItem>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`,
					{ props: { checked } },
				);

				const trigger = screen.getByRole('button', { name: 'Open' });
				await user.click(trigger);

				const item = screen.getByRole('menuitemcheckbox');
				expect(item).toHaveAttribute('aria-checked', ariaChecked);
				expect(item).toHaveAttribute(`data-${dataState}`, '');
			},
		);

		it('toggles the checked state when clicked', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem>Item</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemcheckbox');
			await user.click(item);

			expect(item).toHaveAttribute('aria-checked', 'true');
			expect(item).toHaveAttribute('data-checked', '');

			await user.click(item);

			expect(item).toHaveAttribute('aria-checked', 'false');
			expect(item).toHaveAttribute('data-unchecked', '');
		});

		it(`toggles the checked state when Space is pressed`, async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem>Item</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await act(async () => {
				trigger.focus();
			});
			await user.keyboard('[ArrowDown]');
			const item = screen.getByRole('menuitemcheckbox');

			await waitFor(() => {
				expect(item).toHaveFocus();
			});

			await user.keyboard(`[Space]`);
			expect(item).toHaveAttribute('data-checked', '');

			await user.keyboard(`[Space]`);
			expect(item).toHaveAttribute('data-unchecked', '');
		});

		it('toggles with Space after closing during typeahead and reopening', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem>Settings</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await act(async () => {
				trigger.focus();
			});
			await user.keyboard('[Enter]');
			await waitFor(() => {
				expect(screen.getByRole('menuitemcheckbox')).toHaveFocus();
			});

			await user.keyboard('s[Escape]');
			await waitFor(() => {
				expect(trigger).toHaveFocus();
			});

			await user.keyboard('[Enter]');
			const item = screen.getByRole('menuitemcheckbox');
			await waitFor(() => {
				expect(item).toHaveFocus();
			});
			expect(item).toHaveAttribute('aria-checked', 'false');

			await user.keyboard('[Space]');
			expect(item).toHaveAttribute('aria-checked', 'true');
		});

		it.skipIf(isJSDOM)(
			'does not toggle when Space is pressed during an active typeahead session',
			async () => {
				const onCheckedChange = vi.fn();
				const { user } = await render(
					svelte`
						<script lang="ts">let { onCheckedChange } = $props();</script>
						<Menu.Root open>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.CheckboxItem {onCheckedChange}>Item One</Menu.CheckboxItem>
										<Menu.CheckboxItem {onCheckedChange}>Item Two</Menu.CheckboxItem>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`,
					{ props: { onCheckedChange } },
				);

				const [itemOne, itemTwo] = screen.getAllByRole('menuitemcheckbox');

				await act(async () => {
					itemOne!.focus();
				});

				await user.keyboard('Item T');

				await waitFor(() => {
					expect(itemTwo).toHaveFocus();
				});

				await user.keyboard('[Space]');
				await user.keyboard('[Space]');

				expect(onCheckedChange.mock.calls.length > 0).toBe(false);
				expect(itemTwo).toHaveAttribute('aria-checked', 'false');
			},
		);

		it(`toggles the checked state when Enter is pressed`, async ({ skip }) => {
			if (isJSDOM) {
				skip();
			}

			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem>Item</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await act(async () => {
				trigger.focus();
			});

			await user.keyboard('[ArrowDown]');
			const item = screen.getByRole('menuitemcheckbox');

			await waitFor(() => {
				expect(item).toHaveFocus();
			});

			await user.keyboard(`[Enter]`);
			expect(item).toHaveAttribute('data-checked', '');
		});

		it('calls `onCheckedChange` when the item is clicked', async () => {
			const onCheckedChange = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { onCheckedChange } = $props();</script>
					<Menu.Root>
						<Menu.Trigger>Open</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.CheckboxItem {onCheckedChange}>Item</Menu.CheckboxItem>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { onCheckedChange } },
			);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemcheckbox');
			await user.click(item);

			expect(onCheckedChange.mock.calls.length).toBe(1);
			expect(onCheckedChange.mock.lastCall?.[0]).toBe(true);

			await user.click(item);

			expect(onCheckedChange.mock.calls.length).toBe(2);
			expect(onCheckedChange.mock.lastCall?.[0]).toBe(false);
		});

		it('does not toggle when `onCheckedChange` cancels the event', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem
									onCheckedChange={(_: boolean, eventDetails: { cancel(): void }) => {
										eventDetails.cancel();
									}}
								>
									Item
								</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemcheckbox');
			await user.click(item);

			expect(item).toHaveAttribute('aria-checked', 'false');
			expect(item).not.toHaveAttribute('data-checked');
		});

		it('keeps the state when closed and reopened', async () => {
			const { user } = await render(svelte`
				<Menu.Root modal={false}>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal keepMounted>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem>Item</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await act(() => {
				trigger.focus();
			});

			await user.keyboard('{Enter}');

			const item = screen.getByRole('menuitemcheckbox');
			await user.click(item);

			await user.keyboard('{Enter}');
			await user.keyboard('{Enter}');

			const itemAfterReopen = screen.getByRole('menuitemcheckbox');
			expect(itemAfterReopen).toHaveAttribute('aria-checked', 'true');
			expect(itemAfterReopen).toHaveAttribute('data-checked');
		});
	});

	describe('prop: closeOnClick', () => {
		it('when `closeOnClick=true`, closes the menu when the item is clicked', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem closeOnClick>Item</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemcheckbox');
			await user.click(item);

			expect(screen.queryByRole('menu')).toBe(null);
		});

		it('does not close the menu when the item is clicked by default', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem>Item</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemcheckbox');
			await user.click(item);

			expect(screen.queryByRole('menu')).not.toBe(null);
		});
	});

	describe('prop: focusableWhenDisabled', () => {
		it('can be focused but not interacted with when disabled', async () => {
			const handleCheckedChange = vi.fn();
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleCheckedChange, handleClick, handleKeyDown, handleKeyUp } = $props();</script>
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.CheckboxItem
										disabled
										onCheckedChange={handleCheckedChange}
										onclick={handleClick}
										onkeydown={handleKeyDown}
										onkeyup={handleKeyUp}
									>
										Item
									</Menu.CheckboxItem>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { handleCheckedChange, handleClick, handleKeyDown, handleKeyUp } },
			);

			const item = screen.getByRole('menuitemcheckbox');
			await act(() => item.focus());
			expect(item).toHaveFocus();

			fireEvent.keyDown(item, { key: 'Enter' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleCheckedChange.mock.calls.length).toBe(0);

			fireEvent.keyUp(item, { key: 'Space' });
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleCheckedChange.mock.calls.length).toBe(0);

			fireEvent.click(item);
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleCheckedChange.mock.calls.length).toBe(0);
		});
	});
});
