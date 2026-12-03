// Ported from mui/base-ui packages/react/src/menu/radio-item/MenuRadioItem.test.tsx @ v1.9.0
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

describe('<Menu.RadioItem />', () => {
	const { render, clock } = createRenderer({
		clockOptions: {
			shouldAdvanceTime: true,
		},
	});

	clock.withFakeTimers();

	describeConformance(Menu.RadioItem, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">
				import { setMenuRadioGroupContext } from '../../../src/base/react/menu/radio-group/MenuRadioGroupContext.svelte.js';
				let { Part, partProps, ref = $bindable() } = $props();
				setMenuRadioGroupContext({ value: '0', setValue: () => {}, disabled: false });
			</script>
			<Menu.Root open><Part value="0" {...partProps} bind:ref /></Menu.Root>
		`,
	}));

	it('throws when rendered outside Menu.RadioGroup', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Menu.Root open>
						<Menu.RadioItem value="one" />
					</Menu.Root>
				`),
			).rejects.toThrow(
				'Base UI: MenuRadioGroupContext is missing. MenuRadioGroup parts must be placed within <Menu.RadioGroup>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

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
								<Menu.RadioGroup>
								<Menu.RadioItem value={1} id="item-1">
									{#snippet render(props)}{@render loggingRoot(props, spies[0])}{/snippet}
									1
								</Menu.RadioItem>
								<Menu.RadioItem value={2} id="item-2">
									{#snippet render(props)}{@render loggingRoot(props, spies[1])}{/snippet}
									2
								</Menu.RadioItem>
								<Menu.RadioItem value={3} id="item-3">
									{#snippet render(props)}{@render loggingRoot(props, spies[2])}{/snippet}
									3
								</Menu.RadioItem>
								<Menu.RadioItem value={4} id="item-4">
									{#snippet render(props)}{@render loggingRoot(props, spies[3])}{/snippet}
									4
								</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { spies: [renderItem1Spy, renderItem2Spy, renderItem3Spy, renderItem4Spy] } },
		);

		const menuItems = screen.getAllByRole('menuitemradio');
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
		it('adds the state and ARIA attributes when selected', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.RadioGroup defaultValue={0}>
									<Menu.RadioItem value={1}>Item</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemradio');
			await user.click(item);

			expect(item).toHaveAttribute('aria-checked', 'true');
			expect(item).toHaveAttribute('data-checked', '');
		});

		it.each([{ key: 'Space' }, { key: 'Enter' }])(
			'selects the item when $key is pressed',
			async ({ key }) => {
				const { user } = await render(svelte`
						<Menu.Root>
							<Menu.Trigger>Open</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.RadioGroup defaultValue={0}>
										<Menu.RadioItem value={1}>Item</Menu.RadioItem>
									</Menu.RadioGroup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`);

				const trigger = screen.getByRole('button', { name: 'Open' });
				await act(async () => {
					trigger.focus();
				});
				await user.keyboard('[ArrowDown]');
				const item = screen.getByRole('menuitemradio');

				await waitFor(() => {
					expect(item).toHaveFocus();
				});

				await user.keyboard(`[${key}]`);
				expect(item).toHaveAttribute('data-checked', '');
			},
		);

		it.skipIf(isJSDOM)(
			'does not select when Space is pressed during an active typeahead session',
			async () => {
				const onValueChange = vi.fn();
				const { user } = await render(
					svelte`
						<script lang="ts">let { onValueChange } = $props();</script>
						<Menu.Root open>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.RadioGroup defaultValue={0} {onValueChange}>
											<Menu.RadioItem value={1}>Item One</Menu.RadioItem>
											<Menu.RadioItem value={2}>Item Two</Menu.RadioItem>
										</Menu.RadioGroup>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`,
					{ props: { onValueChange } },
				);

				const [itemOne, itemTwo] = screen.getAllByRole('menuitemradio');

				await act(async () => {
					itemOne!.focus();
				});

				await user.keyboard('Item T');

				await waitFor(() => {
					expect(itemTwo).toHaveFocus();
				});

				await user.keyboard('[Space]');
				await user.keyboard('[Space]');

				expect(onValueChange.mock.calls.length > 0).toBe(false);
				expect(itemTwo).toHaveAttribute('aria-checked', 'false');
			},
		);

		it('calls `onValueChange` when the item is clicked', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { onValueChange } = $props();</script>
					<Menu.Root>
						<Menu.Trigger>Open</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.RadioGroup defaultValue={0} {onValueChange}>
										<Menu.RadioItem value={1}>Item</Menu.RadioItem>
									</Menu.RadioGroup>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { onValueChange } },
			);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemradio');
			await user.click(item);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toBe(1);
		});

		it('does not select when `onValueChange` cancels the event', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.RadioGroup
									defaultValue={0}
									onValueChange={(_: unknown, eventDetails: { cancel(): void }) => {
										eventDetails.cancel();
									}}
								>
									<Menu.RadioItem value={1}>Item</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemradio');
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
								<Menu.RadioGroup defaultValue={0}>
									<Menu.RadioItem value={1}>Item</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemradio');
			await user.click(item);

			await user.click(trigger); // close the menu

			await waitFor(() => {
				expect(screen.queryByRole('menu')).toBe(null);
			});

			await user.click(trigger); // reopen the menu

			const itemAfterReopen = await screen.findByRole('menuitemradio');
			expect(itemAfterReopen).toHaveAttribute('aria-checked', 'true');
			expect(itemAfterReopen).toHaveAttribute('data-checked', '');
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
								<Menu.RadioGroup defaultValue={0}>
									<Menu.RadioItem closeOnClick value={1}>Item</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemradio');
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
								<Menu.RadioGroup defaultValue={0}>
									<Menu.RadioItem value={1}>Item</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitemradio');
			await user.click(item);

			expect(screen.queryByRole('menu')).not.toBe(null);
		});
	});

	describe('prop: focusableWhenDisabled', () => {
		it('can be focused but not interacted with when a radio group is disabled', async () => {
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();
			const handleValueChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleClick, handleKeyDown, handleKeyUp, handleValueChange } = $props();</script>
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.RadioGroup defaultValue={0} disabled onValueChange={handleValueChange}>
										<Menu.RadioItem
											value="one"
											onclick={handleClick}
											onkeydown={handleKeyDown}
											onkeyup={handleKeyUp}
										>
											one
										</Menu.RadioItem>
										<Menu.RadioItem
											value="two"
											onclick={handleClick}
											onkeydown={handleKeyDown}
											onkeyup={handleKeyUp}
										>
											two
										</Menu.RadioItem>
									</Menu.RadioGroup>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { handleClick, handleKeyDown, handleKeyUp, handleValueChange } },
			);

			const [item1, item2] = screen.getAllByRole('menuitemradio');

			expect(item1).toHaveAttribute('data-disabled');
			expect(item2).toHaveAttribute('data-disabled');

			await act(() => item1!.focus());
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1!, { key: 'Enter' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			fireEvent.keyUp(item1!, { key: 'Space' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			fireEvent.click(item1!);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			fireEvent.keyDown(item1!, { key: 'ArrowDown' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2!, { key: 'Enter' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			fireEvent.keyUp(item2!, { key: 'Space' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);

			fireEvent.click(item2!);
			expect(handleClick.mock.calls.length).toBe(0);
			expect(handleValueChange.mock.calls.length).toBe(0);
		});
	});

	it('can be focused but not interacted with when individual items are disabled', async () => {
		const handleClick = vi.fn();
		const handleKeyDown = vi.fn();
		const handleKeyUp = vi.fn();
		const handleValueChange = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { handleClick, handleKeyDown, handleKeyUp, handleValueChange } = $props();</script>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.RadioGroup defaultValue={0} onValueChange={handleValueChange}>
									<Menu.RadioItem
										value="one"
										onclick={handleClick}
										onkeydown={handleKeyDown}
										onkeyup={handleKeyUp}
										disabled
									>
										one
									</Menu.RadioItem>
									<Menu.RadioItem
										value="two"
										onclick={handleClick}
										onkeydown={handleKeyDown}
										onkeyup={handleKeyUp}
									>
										two
									</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { handleClick, handleKeyDown, handleKeyUp, handleValueChange } },
		);

		const [item1, item2] = screen.getAllByRole('menuitemradio');

		expect(item1).toHaveAttribute('data-disabled');
		expect(item2).not.toHaveAttribute('data-disabled');

		await act(() => item1!.focus());
		expect(item1).toHaveFocus();

		fireEvent.keyDown(item1!, { key: 'Enter' });
		expect(handleKeyDown.mock.calls.length).toBe(0);
		expect(handleClick.mock.calls.length).toBe(0);
		expect(handleValueChange.mock.calls.length).toBe(0);

		fireEvent.keyUp(item1!, { key: 'Space' });
		expect(handleKeyDown.mock.calls.length).toBe(0);
		expect(handleClick.mock.calls.length).toBe(0);
		expect(handleValueChange.mock.calls.length).toBe(0);

		fireEvent.click(item1!);
		expect(handleClick.mock.calls.length).toBe(0);
		expect(handleValueChange.mock.calls.length).toBe(0);

		fireEvent.keyDown(item1!, { key: 'ArrowDown' });
		expect(handleKeyDown.mock.calls.length).toBe(0);
		expect(item2).toHaveFocus();

		fireEvent.keyDown(item2!, { key: 'Enter' });
		expect(handleKeyDown.mock.calls.length).toBe(1);
		expect(handleClick.mock.calls.length).toBe(1);
		expect(handleValueChange.mock.calls.length).toBe(1);
		expect(handleValueChange.mock.calls[0]![0]).toBe('two');

		fireEvent.keyDown(item2!, { key: 'ArrowDown' });
		await waitFor(() => {
			expect(item1).toHaveFocus();
		});
	});
});
