// Ported from mui/base-ui packages/react/src/popover/backdrop/PopoverBackdrop.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import type { PopoverBackdropState } from '../../../src/popover/types.js';
import { createRenderer, describeConformance, screen, svelte, waitFor } from '../../utils/index.js';

describe('<Popover.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open><Part {...partProps} bind:ref /></Popover.Root>
		`,
	}));

	it.each([false, true])(
		'does not start an entry phase when initially open (controlled=%s)',
		async (controlled) => {
			const statuses = new Set<PopoverBackdropState['transitionStatus']>();

			// Svelte: the render snippet's `{@const}` re-runs when its state changes, which is when React's
			// `RecordState` layout effect runs. The element reads it because `{@const}` is lazy.
			await render(
				svelte`
					<script lang="ts">let { controlled, record } = $props();</script>
					<Popover.Root open={controlled ? true : undefined} defaultOpen={!controlled}>
						<Popover.Backdrop>
							{#snippet render(props, state)}
								{@const recorded = record(state.transitionStatus)}
								<div {...props} data-recorded={recorded}></div>
							{/snippet}
						</Popover.Backdrop>
					</Popover.Root>
				`,
				{
					props: {
						controlled,
						record: (status: PopoverBackdropState['transitionStatus']) => {
							statuses.add(status);
						},
					},
				},
			);

			expect(statuses).toEqual(new Set([undefined]));
		},
	);

	it('sets `pointer-events: none` style on backdrop if opened by hover', async () => {
		const { user } = await render(svelte`
			<Popover.Root>
				<Popover.Trigger delay={0} openOnHover>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Backdrop data-testid="backdrop" />
					<Popover.Positioner>
						<Popover.Popup />
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		await user.hover(screen.getByText('Open'));

		expect(screen.getByTestId('backdrop').style.pointerEvents).toBe('none');
	});

	it('does not set `pointer-events: none` style on backdrop if opened by click', async () => {
		const { user } = await render(svelte`
			<Popover.Root>
				<Popover.Trigger openOnHover>Open</Popover.Trigger>
				<Popover.Portal>
					<Popover.Backdrop data-testid="backdrop" />
					<Popover.Positioner>
						<Popover.Popup />
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		await user.click(screen.getByText('Open'));

		await waitFor(() => {
			expect(screen.getByTestId('backdrop').style.pointerEvents).not.toBe('none');
		});
	});
});
