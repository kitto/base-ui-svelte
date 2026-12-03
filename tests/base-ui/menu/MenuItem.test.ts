// Ported from mui/base-ui packages/react/src/menu/item/MenuItem.test.tsx @ v1.9.0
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

describe('<Menu.Item />', () => {
	const { render, clock } = createRenderer({
		clockOptions: {
			shouldAdvanceTime: true,
		},
	});

	clock.withFakeTimers();

	describeConformance(Menu.Item, () => ({
		refInstanceof: window.HTMLDivElement,
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open><Part {...partProps} bind:ref /></Menu.Root>
		`,
	}));

	it('throws when rendered outside Menu.Root', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Menu.Item />`)).rejects.toThrow(
				'Base UI: MenuRootContext is missing. Menu parts must be placed within <Menu.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('calls the onClick handler when clicked', async () => {
		const onClick = vi.fn();
		const { user } = await render(
			svelte`
				<script lang="ts">let { onClick } = $props();</script>
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item onclick={onClick} id="item">Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { onClick } },
		);

		const item = screen.getByRole('menuitem');
		await user.click(item);

		expect(onClick.mock.calls.length).toBe(1);
	});

	it('does not close the menu when onClick prevents Base UI handler', async () => {
		const onClick = vi.fn((event) => event.preventBaseUIHandler());
		const { user } = await render(
			svelte`
				<script lang="ts">let { onClick } = $props();</script>
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item onclick={onClick}>Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { onClick } },
		);

		const trigger = screen.getByRole('button', { name: 'Open' });
		await user.click(trigger);

		const item = screen.getByRole('menuitem');
		await user.click(item);

		expect(onClick.mock.calls.length).toBe(1);
		expect(screen.queryByRole('menu')).not.toBe(null);
	});

	it('allows onMouseDown to call preventBaseUIHandler', async () => {
		await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Item onmousedown={(event: any) => event.preventBaseUIHandler()}>Item</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		const item = screen.getByRole('menuitem');

		expect(() => fireEvent.mouseDown(item)).not.toThrow();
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
		const { user } = await render(
			svelte`
				<script lang="ts">let { spies } = $props();</script>
				{#snippet loggingRoot({ children, ...props }: Record<string, any>, spy: () => void)}
					{@const logged = spy(props)}
					<li {...props} data-logged={logged}>{@render children?.()}</li>
				{/snippet}
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item id="item-1">
									{#snippet render(props)}{@render loggingRoot(props, spies[0])}{/snippet}
									1
								</Menu.Item>
								<Menu.Item id="item-2">
									{#snippet render(props)}{@render loggingRoot(props, spies[1])}{/snippet}
									2
								</Menu.Item>
								<Menu.Item id="item-3">
									{#snippet render(props)}{@render loggingRoot(props, spies[2])}{/snippet}
									3
								</Menu.Item>
								<Menu.Item id="item-4">
									{#snippet render(props)}{@render loggingRoot(props, spies[3])}{/snippet}
									4
								</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { spies: [renderItem1Spy, renderItem2Spy, renderItem3Spy, renderItem4Spy] } },
		);

		const menuItems = screen.getAllByRole('menuitem');
		await act(async () => {
			menuItems[0]!.focus();
		});

		renderItem1Spy.mockClear();
		renderItem2Spy.mockClear();
		renderItem3Spy.mockClear();
		renderItem4Spy.mockClear();

		expect(renderItem1Spy.mock.calls.length).toBe(0);

		await user.keyboard('{ArrowDown}'); // highlights '2'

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

	describe('prop: closeOnClick', () => {
		it('closes the menu when the item is clicked by default', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitem');
			await user.click(item);

			expect(screen.queryByRole('menu')).toBe(null);
		});

		it('when `closeOnClick=false` does not close the menu when the item is clicked', async () => {
			const { user } = await render(svelte`
				<Menu.Root>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item closeOnClick={false}>Item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Open' });
			await user.click(trigger);

			const item = screen.getByRole('menuitem');
			await user.click(item);

			expect(screen.queryByRole('menu')).not.toBe(null);
		});
	});

	describe('disabled state', () => {
		it('can be focused but not interacted with when disabled', async () => {
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleClick, handleKeyDown, handleKeyUp } = $props();</script>
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item
										disabled
										onclick={handleClick}
										onkeydown={handleKeyDown}
										onkeyup={handleKeyUp}
									>
										Item
									</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { handleClick, handleKeyDown, handleKeyUp } },
			);

			const item = screen.getByRole('menuitem');
			await act(() => item.focus());
			expect(item).toHaveFocus();

			fireEvent.keyDown(item, { key: 'Enter' });
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);

			fireEvent.keyUp(item, { key: 'Space' });
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);

			fireEvent.click(item);
			expect(handleKeyDown.mock.calls.length).toBe(0);
			expect(handleKeyUp.mock.calls.length).toBe(0);
			expect(handleClick.mock.calls.length).toBe(0);
		});

		it('skips a natively disabled item during keyboard navigation', async () => {
			const { user } = await render(svelte`
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>1</Menu.Item>
								<Menu.Item nativeButton>
									{#snippet render({ children, ...props })}
										<button type="button" disabled {...props}>{@render children?.()}</button>
									{/snippet}
									2
								</Menu.Item>
								<Menu.Item>3</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const [firstItem, , lastItem] = screen.getAllByRole('menuitem');
			await act(async () => {
				firstItem!.focus();
			});

			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				expect(lastItem).toHaveFocus();
			});

			await user.keyboard('{ArrowUp}');
			await waitFor(() => {
				expect(firstItem).toHaveFocus();
			});
		});
	});
});
