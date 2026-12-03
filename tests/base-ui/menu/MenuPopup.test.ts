// Ported from mui/base-ui packages/react/src/menu/popup/MenuPopup.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	popupFocusPropsTests,
	screen,
	svelte,
	wait,
	waitFor,
} from '../../utils/index.js';

describe('<Menu.Popup />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Popup, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner><Part {...partProps} bind:ref /></Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
	}));

	it('throws when rendered outside Menu.Positioner', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Menu.Root open>
						<Menu.Popup />
					</Menu.Root>
				`),
			).rejects.toThrow(
				'Base UI: MenuPositionerContext is missing. MenuPositioner parts must be placed within <Menu.Positioner>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('uses an aria-label instead of the trigger label', async () => {
		await render(svelte`
			<Menu.Root open>
				<Menu.Trigger>Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup aria-label="Commands" />
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		const popup = screen.getByRole('menu', { name: 'Commands' });
		expect(popup).not.toHaveAttribute('aria-labelledby');
	});

	it('uses aria-labelledby from a render element', async () => {
		// Svelte: a render snippet sets its own attributes after spreading the part's props.
		await render(svelte`
			<Menu.Root open>
				<span id="commands-label">Commands</span>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							{#snippet render({ children, ...props })}
								<section {...props} aria-labelledby="commands-label">{@render children?.()}</section>
							{/snippet}
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		expect(screen.getByRole('menu', { name: 'Commands' })).toHaveAttribute(
			'aria-labelledby',
			'commands-label',
		);
	});

	// DIVERGENCE: React events bubble from a portal through the component tree, so a toolbar around
	// the menu would see the popup's arrow keys and the popup stops them. Svelte events follow the
	// DOM, so a portaled popup's keys never reach the toolbar and the parent here sees neither key.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('stops toolbar navigation keys without blocking ordinary key events', async () => {
		const onParentKeyDown = vi.fn();

		await render(
			svelte`
				<script lang="ts">
					import { setToolbarRootContext } from '../../../src/base/react/toolbar/root/ToolbarRootContext.svelte.js';
					let { onParentKeyDown } = $props();
					setToolbarRootContext({ disabled: false, orientation: 'horizontal' });
				</script>
				<div onkeydown={onParentKeyDown} role="presentation">
					<Menu.Root>
						<Menu.Portal keepMounted>
							<Menu.Positioner>
								<Menu.Popup data-testid="popup" />
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</div>
			`,
			{ props: { onParentKeyDown } },
		);

		const popup = screen.getByTestId('popup');
		fireEvent(
			popup,
			new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }),
		);
		expect(onParentKeyDown).not.toHaveBeenCalled();

		fireEvent(popup, new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'F1' }));
		expect(onParentKeyDown).toHaveBeenCalled();
		expect(onParentKeyDown.mock.calls.every(([event]) => event.key === 'F1')).toBe(true);
	});

	it('enters the items at the list boundary when an arrow key leaves custom popup content', async () => {
		const { user } = await render(svelte`
			<Menu.Root>
				<Menu.Trigger>Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<button type="button">Custom</button>
							<Menu.Item>One</Menu.Item>
							<Menu.Item>Two</Menu.Item>
							<Menu.Item>Three</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		await user.click(screen.getByRole('button', { name: 'Open' }));
		const one = await screen.findByRole('menuitem', { name: 'One' });
		await act(async () => one.focus());
		await user.keyboard('[ArrowDown]');
		// Mid-list, so continuing from the highlight would reach Three instead.
		await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());

		await act(async () => screen.getByRole('button', { name: 'Custom' }).focus());
		await user.keyboard('[ArrowDown]');

		await waitFor(() => expect(one).toHaveFocus());
	});

	it('moves focus into the items when the boundary item is already highlighted', async () => {
		const { user } = await render(svelte`
			<Menu.Root>
				<Menu.Trigger>Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<a href="#profile">Profile</a>
							<Menu.Item>One</Menu.Item>
							<Menu.Item>Two</Menu.Item>
							<Menu.Item>Three</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		await act(async () => screen.getByRole('button', { name: 'Open' }).focus());
		await user.keyboard('[Enter]');

		const one = await screen.findByRole('menuitem', { name: 'One' });
		await waitFor(() => expect(one).toHaveAttribute('data-highlighted'));
		await act(async () => screen.getByRole('link', { name: 'Profile' }).focus());
		expect(one).toHaveAttribute('data-highlighted');

		await user.keyboard('[ArrowDown]');
		await waitFor(() => expect(one).toHaveFocus());

		await user.keyboard('[ArrowDown]');
		await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());
	});

	it('moves focus into the items when the last item is already highlighted', async () => {
		const { user } = await render(svelte`
			<Menu.Root>
				<Menu.Trigger>Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<a href="#profile">Profile</a>
							<Menu.Item>One</Menu.Item>
							<Menu.Item>Two</Menu.Item>
							<Menu.Item>Three</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		await act(async () => screen.getByRole('button', { name: 'Open' }).focus());
		await user.keyboard('[ArrowUp]');

		const three = await screen.findByRole('menuitem', { name: 'Three' });
		await waitFor(() => expect(three).toHaveAttribute('data-highlighted'));
		await act(async () => screen.getByRole('link', { name: 'Profile' }).focus());
		expect(three).toHaveAttribute('data-highlighted');

		await user.keyboard('[ArrowUp]');
		await waitFor(() => expect(three).toHaveFocus());

		await user.keyboard('[ArrowUp]');
		await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus());
	});

	popupFocusPropsTests({
		render,
		initialFocus: false,
		createComponent: svelte`
			<script lang="ts">let { children, finalFocus } = $props();</script>
			<Menu.Root>
				<Menu.Trigger>Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup {finalFocus}>
							{@render children?.()}
							<Menu.Item>Close</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
	});

	describe('prop: finalFocus', () => {
		it('receives the interaction type of the item press that closed the menu', async () => {
			const finalFocus = vi.fn(() => true);

			const { user } = await render(
				svelte`
					<script lang="ts">let { finalFocus } = $props();</script>
					<Menu.Root>
						<Menu.Trigger>Open</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup {finalFocus}>
									<Menu.Item>Close</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { finalFocus } },
			);

			const trigger = screen.getByText('Open');

			await user.click(trigger);
			const item = await screen.findByText('Close');
			fireEvent.pointerDown(item, { pointerType: 'mouse' });
			fireEvent.click(item, { detail: 1 });
			await waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			expect(finalFocus).toHaveBeenLastCalledWith('mouse');

			await user.keyboard('{Enter}');
			await screen.findByText('Close');
			await user.keyboard('{Enter}');
			await waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			expect(finalFocus).toHaveBeenLastCalledWith('keyboard');
		});

		it('receives the mouse interaction type after a drag-release item selection', async () => {
			const finalFocus = vi.fn(() => true);

			await render(
				svelte`
					<script lang="ts">let { finalFocus } = $props();</script>
					<Menu.Root>
						<Menu.Trigger>Open</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup {finalFocus}>
									<Menu.Item>Close</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { finalFocus } },
			);

			const trigger = screen.getByText('Open');
			fireEvent.mouseDown(trigger);
			const item = await screen.findByText('Close');

			// Drag-release selection is only armed 200ms after the trigger press.
			await act(() => wait(200));
			fireEvent.mouseUp(item);

			await waitFor(() => {
				expect(screen.queryByText('Close')).toBe(null);
			});
			expect(finalFocus).toHaveBeenLastCalledWith('mouse');
		});
	});
});
