// Ported from mui/base-ui packages/react/src/popover/close/PopoverClose.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

function isElementOrAncestorInert(element: HTMLElement) {
	let current: HTMLElement | null = element;
	while (current) {
		if (current.getAttribute('aria-hidden') === 'true' || current.hasAttribute('inert')) {
			return true;
		}
		current = current.parentElement;
	}
	return false;
}

describe('<Popover.Close />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Close, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup><Part {...partProps} bind:ref /></Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
	}));

	it('renders when popover is closed', async () => {
		await render(svelte`
			<Popover.Root>
				<Popover.Close aria-label="Close popover" />
			</Popover.Root>
		`);

		expect(screen.queryByRole('button', { name: 'Close popover' })).not.toBe(null);
	});

	it('should close popover when clicked', async () => {
		await render(svelte`
			<Popover.Root defaultOpen>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup>
							Content
							<Popover.Close data-testid="close" />
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		expect(screen.queryByText('Content')).not.toBe(null);

		fireEvent.click(screen.getByTestId('close'));

		expect(screen.queryByText('Content')).toBe(null);
	});

	it('keeps the trigger when closing with a tooltip trigger close button', async () => {
		const handleOpenChange = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { handleOpenChange } = $props();</script>
				<Popover.Root defaultOpen onOpenChange={handleOpenChange}>
					<Popover.Trigger id="trigger-1">Trigger</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								Content
								<Popover.Close data-testid="close">
									{#snippet render({ children: _children, ...popoverCloseProps })}
										<Tooltip.Root>
											<Tooltip.Trigger {...popoverCloseProps}>Close</Tooltip.Trigger>
											<Tooltip.Portal>
												<Tooltip.Positioner>
													<Tooltip.Popup>Tooltip</Tooltip.Popup>
												</Tooltip.Positioner>
											</Tooltip.Portal>
										</Tooltip.Root>
									{/snippet}
								</Popover.Close>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`,
			{ props: { handleOpenChange } },
		);

		expect(screen.queryByText('Content')).not.toBe(null);

		fireEvent.click(screen.getByTestId('close'));

		expect(screen.queryByText('Content')).toBe(null);
		expect(handleOpenChange.mock.calls[0][0]).toBe(false);
		expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.closePress);
		expect(handleOpenChange.mock.calls[0][1].trigger?.id).toBe('trigger-1');
	});

	// `triggerId` can point at a trigger that isn't mounted (for example while a controlled id is
	// being handed over), but the popup is still anchored to the element it opened against, so the
	// close event has to report that element rather than nothing.
	it('falls back to the active trigger element when the active trigger id is unregistered', async () => {
		const handleOpenChange = vi.fn();

		const { setProps } = await render(
			svelte`
				<script lang="ts">let { triggerId, handleOpenChange } = $props();</script>
				<Popover.Root open {triggerId} onOpenChange={handleOpenChange}>
					<Popover.Trigger id="trigger-1">Trigger</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								Content
								<Popover.Close data-testid="close" />
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`,
			{ props: { triggerId: 'trigger-1', handleOpenChange } },
		);

		await act(async () => {
			await setProps({ triggerId: 'unregistered' });
		});

		fireEvent.click(screen.getByTestId('close'));

		expect(handleOpenChange).toHaveBeenCalledTimes(1);
		expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.closePress);
		expect(handleOpenChange.mock.calls[0][1].trigger).toBe(
			screen.getByRole('button', {
				name: 'Trigger',
			}),
		);
	});

	it('reports no trigger when the active trigger id has no mounted trigger', async () => {
		const handleOpenChange = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { handleOpenChange } = $props();</script>
				<Popover.Root defaultOpen defaultTriggerId="never-mounted" onOpenChange={handleOpenChange}>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								Content
								<Popover.Close data-testid="close" />
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`,
			{ props: { handleOpenChange } },
		);

		fireEvent.click(screen.getByTestId('close'));

		expect(screen.queryByText('Content')).toBe(null);
		expect(handleOpenChange).toHaveBeenCalledTimes(1);
		expect(handleOpenChange.mock.calls[0][1].reason).toBe(REASONS.closePress);
		expect(handleOpenChange.mock.calls[0][1].trigger).toBe(undefined);
	});

	it.each([true, 'trap-focus'] as const)(
		'enables modal focus management when `modal=%s` and close is rendered',
		async (modal) => {
			await render(
				svelte`
					<script lang="ts">let { modal } = $props();</script>
					<div>
						<button data-testid="outside">Outside</button>
						<Popover.Root defaultOpen {modal}>
							<Popover.Trigger>Trigger</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner>
									<Popover.Popup>
										<Popover.Close aria-label="Close popover" />
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					</div>
				`,
				{ props: { modal } },
			);

			await waitFor(() => {
				expect(isElementOrAncestorInert(screen.getByTestId('outside'))).toBe(true);
			});
		},
	);

	it('does not enable modal focus management when close is not rendered', async () => {
		await render(svelte`
			<div>
				<button data-testid="outside">Outside</button>
				<Popover.Root defaultOpen modal>
					<Popover.Trigger>Trigger</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>Content</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			</div>
		`);

		expect(screen.getByText('Content')).toBeVisible();
		expect(isElementOrAncestorInert(screen.getByTestId('outside'))).toBe(false);
	});
});
