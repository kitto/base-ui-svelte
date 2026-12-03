// Ported from mui/base-ui packages/react/src/tooltip/trigger/TooltipTrigger.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { Tooltip } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	resetBrowserPointer,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Tooltip.Trigger />', () => {
	// Tests here hover triggers with the real pointer and leave it resting on one, which the next
	// render would put a fresh trigger under, opening the tooltip before the test interacts.
	beforeEach(resetBrowserPointer);

	const { render } = createRenderer();

	describeConformance(Tooltip.Trigger, () => ({
		refInstanceof: window.HTMLButtonElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tooltip.Root><Part {...partProps} bind:ref /></Tooltip.Root>
		`,
	}));

	it('throws a descriptive error when rendered without a root or a handle', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Tooltip.Trigger>Trigger</Tooltip.Trigger>`)).rejects.toThrow(
				'Base UI: <Tooltip.Trigger> must be either used within a <Tooltip.Root> component or provided with a handle.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('removes `data-popup-open` as soon as `open` becomes false', async () => {
		await render(svelte`
			<script lang="ts">
				let open = $state(false);
			</script>
			<Tooltip.Root
				{open}
				onOpenChange={(nextOpen, eventDetails) => {
					if (!nextOpen) {
						eventDetails.preventUnmountOnClose();
					}
					open = nextOpen;
				}}
			>
				<Tooltip.Trigger
					data-testid="trigger"
					delay={0}
					closeDelay={0}
					style="pointer-events: none"
				>
					Trigger
				</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup>Content</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`);
		const trigger = screen.getByTestId('trigger');

		fireEvent.mouseEnter(trigger);
		fireEvent.mouseMove(trigger);
		await act(async () => flushMicrotasks());
		expect(trigger).toHaveAttribute('data-popup-open');
		expect(screen.getByText('Content')).not.toBe(null);

		fireEvent.mouseLeave(trigger);
		await act(async () => flushMicrotasks());
		expect(trigger).not.toHaveAttribute('data-popup-open');
		expect(screen.getByText('Content')).not.toBe(null);
	});

	it('opens when the rendered trigger element has its own id', async () => {
		const { user } = await render(svelte`
			<Tooltip.Root>
				<Tooltip.Trigger delay={0} closeDelay={0}>
					{#snippet render({ children, ...props })}
						<button {...props} id="custom-button" data-testid="trigger" type="button">
							{@render children?.()}
						</button>
					{/snippet}
					Trigger
				</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`);

		const trigger = screen.getByTestId('trigger');

		expect(trigger).toHaveAttribute('id', 'custom-button');

		await user.hover(trigger);

		await waitFor(() => {
			expect(screen.getByTestId('popup')).not.toBe(null);
		});
		expect(trigger).toHaveAttribute('data-popup-open');
	});

	it.skipIf(isJSDOM)(
		'opens on delayed hover when rendered as a disabled toolbar button',
		async () => {
			const { user } = await render(svelte`
			<Toolbar.Root>
				<Tooltip.Root>
					<Tooltip.Trigger delay={20}>
						{#snippet render(props)}
							<Toolbar.Button {...props} disabled data-testid="trigger" />
						{/snippet}
						Push
					</Tooltip.Trigger>
					<Tooltip.Portal>
						<Tooltip.Positioner>
							<Tooltip.Popup data-testid="popup">Nothing to push</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				</Tooltip.Root>
			</Toolbar.Root>
		`);

			const trigger = screen.getByTestId('trigger');

			expect(trigger).not.toHaveAttribute('disabled');
			expect(trigger).toHaveAttribute('aria-disabled', 'true');

			await user.hover(trigger);

			await waitFor(() => {
				expect(screen.getByTestId('popup')).not.toBe(null);
			});
		},
	);
});
