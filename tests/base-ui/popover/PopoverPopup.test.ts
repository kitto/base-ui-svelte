// Ported from mui/base-ui packages/react/src/popover/popup/PopoverPopup.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	popupFocusPropsTests,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Popover.Popup />', () => {
	const { render, clock } = createRenderer();

	describeConformance(Popover.Popup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner><Part {...partProps} bind:ref /></Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Popover.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Popover.Popup />`)).rejects.toThrow(
				'Base UI: PopoverRootContext is missing. Popover parts must be placed within <Popover.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('throws a descriptive error when rendered outside <Popover.Positioner>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Popover.Root open>
						<Popover.Portal>
							<Popover.Popup />
						</Popover.Portal>
					</Popover.Root>
				`),
			).rejects.toThrow(
				'Base UI: PopoverPositionerContext is missing. PopoverPositioner parts must be placed within <Popover.Positioner>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('should render the children', async () => {
		await render(svelte`
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup>Content</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		expect(screen.getByText('Content')).not.toBe(null);
	});

	popupFocusPropsTests({
		render,
		createComponent: svelte`
			<script lang="ts">let { children, ...focusProps } = $props();</script>
			<Popover.Root>
				<Popover.Trigger>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup {...focusProps}>
							{@render children?.()}
							<Popover.Close>Close</Popover.Close>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
	});

	it.skipIf(isJSDOM)('focuses the popup when the active element becomes display:none', async () => {
		const { user } = await render(svelte`
			<script lang="ts">let hidden = $state(false);</script>
			<Popover.Root open>
				<Popover.Trigger>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup data-testid="popup">
							<button
								data-testid="hide-button"
								style:display={hidden ? 'none' : undefined}
								onclick={() => (hidden = true)}
							>
								Hide
							</button>
							<input />
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		await waitFor(() => {
			expect(screen.getByTestId('hide-button')).toHaveFocus();
		});

		await user.click(screen.getByTestId('hide-button'));

		await waitFor(() => {
			expect(screen.getByTestId('popup')).toHaveFocus();
		});
	});

	describe('openOnHover: delay + click', () => {
		clock.withFakeTimers();

		it('returns focus to the trigger if opened by click before the hover delay completes', async () => {
			await render(svelte`
				<Popover.Root>
					<Popover.Trigger openOnHover delay={300}>Open</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								<Popover.Close>Close</Popover.Close>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`);

			const trigger = screen.getByText('Open');

			fireEvent.mouseEnter(trigger);
			fireEvent.mouseMove(trigger);

			await clock.tick(100);

			fireEvent.click(trigger);
			await flushMicrotasks();

			expect(screen.getByText('Close')).not.toBe(null);

			await clock.tick(1000);
			await flushMicrotasks();

			fireEvent.click(screen.getByText('Close'));
			await flushMicrotasks();

			expect(trigger).toHaveFocus();
		});
	});

	describe('inside a toolbar', () => {
		// Svelte: `ToolbarPopover` is fixtures/ToolbarPopover.svelte.

		// The popup is portaled but still bubbles React events up to `Toolbar.Root`, whose composite
		// handler would move the roving highlight and pull focus out of the open popup.
		// PENDING(toolbar): the inherited Toolbar.Button has no `render` prop yet, so it cannot render
		// a Popover.Trigger.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not relay composite keys from the popup to the toolbar', async () => {
			const { user } = await render(svelte`
				<script lang="ts">import ToolbarPopover from './fixtures/ToolbarPopover.svelte';</script>
				<ToolbarPopover>
					<button type="button">Inside</button>
				</ToolbarPopover>
			`);

			// The toolbar itself still navigates with the same key, so a passing assertion below can't
			// come from an inert toolbar.
			await user.keyboard('[Tab]');
			expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
			await user.keyboard('[ArrowRight]');
			const trigger = screen.getByRole('button', { name: 'Open' });
			await waitFor(() => {
				expect(trigger).toHaveFocus();
			});

			await user.keyboard('[Enter]');
			const insideButton = screen.getByRole('button', { name: 'Inside' });
			await waitFor(() => {
				expect(insideButton).toHaveFocus();
			});

			await user.keyboard('[ArrowRight]');
			await flushMicrotasks();

			expect(insideButton).toHaveFocus();
			expect(screen.getByRole('button', { name: 'Last' })).not.toHaveFocus();
		});

		// Shielding the toolbar must not disable the keys inside the popup: only propagation is
		// stopped, so native caret movement in popup content keeps working.
		// PENDING(toolbar): the inherited Toolbar.Button has no `render` prop yet, so it cannot render
		// a Popover.Trigger.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('keeps composite keys working inside the popup content', async () => {
			const { user } = await render(svelte`
				<script lang="ts">import ToolbarPopover from './fixtures/ToolbarPopover.svelte';</script>
				<ToolbarPopover>
					<input value="ab" />
				</ToolbarPopover>
			`);

			await user.click(screen.getByRole('button', { name: 'Open' }));

			const input = screen.getByRole('textbox') as HTMLInputElement;
			await waitFor(() => {
				expect(input).toHaveFocus();
			});

			await act(async () => {
				input.setSelectionRange(0, 0);
			});
			await user.keyboard('[ArrowRight]');

			expect(input.selectionStart).toBe(1);
			expect(screen.getByRole('button', { name: 'Last' })).not.toHaveFocus();
		});
	});
});
