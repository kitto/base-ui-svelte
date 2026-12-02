// Ported from mui/base-ui packages/react/src/tooltip/viewport/TooltipViewport.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Tooltip } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	viewportConformanceTests,
	waitFor,
} from '../../utils/index.js';

describe('<Tooltip.Viewport />', () => {
	const { render } = createRenderer();

	describeConformance(Tooltip.Viewport, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tooltip.Root open>
				<Tooltip.Trigger>Trigger</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup><Part {...partProps} bind:ref /></Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`,
	}));

	viewportConformanceTests({
		render,
		openOn: 'focus',
		createComponent: svelte`
			<script lang="ts">
				let { root, triggers, portal, positioner, popup, viewport, renderContent } = $props();
			</script>
			<Tooltip.Root {...root}>
				{#snippet children({ payload })}
					{#each triggers as { key, children: label, ...triggerProps }, index (key ?? index)}
						<Tooltip.Trigger delay={0} {...triggerProps}>{label}</Tooltip.Trigger>
					{/each}
					<Tooltip.Portal {...portal}>
						<Tooltip.Positioner {...positioner}>
							<Tooltip.Popup {...popup}>
								<Tooltip.Viewport {...viewport}>{@render renderContent(payload)}</Tooltip.Viewport>
							</Tooltip.Popup>
						</Tooltip.Positioner>
					</Tooltip.Portal>
				{/snippet}
			</Tooltip.Root>
		`,
	});

	it.skipIf(isJSDOM)('anchors the positioner from the far edge while it transitions', async () => {
		await render(svelte`
			<Tooltip.Root>
				{@html '<style>[data-testid="positioner"] { transition: transform 100ms; }</style>'}
				<!-- Leave room on the left so the popup does not flip. -->
				<Tooltip.Trigger delay={0} closeDelay={0} style="position: fixed; top: 200px; left: 300px">
					Trigger
				</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner side="left" data-testid="positioner">
						<Tooltip.Popup>
							<Tooltip.Viewport>Content</Tooltip.Viewport>
						</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`);

		const trigger = screen.getByRole('button', { name: 'Trigger' });

		await act(async () => trigger.focus());

		const positioner = await screen.findByTestId('positioner');

		await waitFor(() => {
			expect(positioner).toHaveAttribute('data-side', 'left');
		});

		// A transitioning popup on the left side is positioned from the right edge so a size change
		// keeps its far edge in place.
		await waitFor(() => {
			expect(positioner.style.right).not.toBe('');
		});
		expect(positioner.style.left).toBe('');
	});

	it.skipIf(isJSDOM)('should mirror the instant animation type of the tooltip', async () => {
		await render(svelte`
			<Tooltip.Root>
				<Tooltip.Trigger delay={0} closeDelay={0}>Trigger</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup>
							<Tooltip.Viewport data-testid="viewport">Content</Tooltip.Viewport>
						</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`);

		const trigger = screen.getByRole('button', { name: 'Trigger' });

		await act(async () => trigger.focus());

		await waitFor(() => {
			expect(screen.getByTestId('viewport')).toHaveAttribute('data-instant', 'focus');
		});
	});
});
