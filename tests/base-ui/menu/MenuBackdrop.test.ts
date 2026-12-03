// Ported from mui/base-ui packages/react/src/menu/backdrop/MenuBackdrop.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import type { MenuBackdropState } from '../../../src/menu/index.js';
import { createRenderer, describeConformance, screen, svelte, waitFor } from '../../utils/index.js';

describe('<Menu.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open><Part {...partProps} bind:ref /></Menu.Root>
		`,
	}));

	it.each([false, true])(
		'does not start an entry phase when initially open (controlled=%s)',
		async (controlled) => {
			const statuses = new Set<MenuBackdropState['transitionStatus']>();

			// Svelte: the render snippet's `{@const}` re-runs when its state changes, which is when React's
			// `RecordState` layout effect runs. The element reads it because `{@const}` is lazy.
			await render(
				svelte`
					<script lang="ts">let { controlled, record } = $props();</script>
					<Menu.Root open={controlled ? true : undefined} defaultOpen={!controlled}>
						<Menu.Backdrop>
							{#snippet render(props, state)}
								{@const recorded = record(state.transitionStatus)}
								<div {...props} data-recorded={recorded}></div>
							{/snippet}
						</Menu.Backdrop>
					</Menu.Root>
				`,
				{
					props: {
						controlled,
						record: (status: MenuBackdropState['transitionStatus']) => {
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
			<Menu.Root>
				<Menu.Trigger delay={0} openOnHover>Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Backdrop data-testid="backdrop" />
					<Menu.Positioner>
						<Menu.Popup />
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		await user.hover(screen.getByText('Open'));

		expect(screen.getByTestId('backdrop').style.pointerEvents).toBe('none');
	});

	it('does not set `pointer-events: none` style on backdrop if opened by click', async () => {
		const { user } = await render(svelte`
			<Menu.Root>
				<Menu.Trigger delay={0}>Open</Menu.Trigger>
				<Menu.Portal>
					<Menu.Backdrop data-testid="backdrop" />
					<Menu.Positioner>
						<Menu.Popup />
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		await user.click(screen.getByText('Open'));

		await waitFor(() => {
			expect(screen.getByTestId('backdrop').style.pointerEvents).not.toBe('none');
		});
	});
});
