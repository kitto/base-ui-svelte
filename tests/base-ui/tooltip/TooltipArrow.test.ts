// Ported from mui/base-ui packages/react/src/tooltip/arrow/TooltipArrow.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Tooltip } from '../../../src/index.js';
import { createRenderer, describeConformance, isJSDOM, screen, svelte } from '../../utils/index.js';

describe('<Tooltip.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(Tooltip.Arrow, () => ({
		refInstanceof: window.Element,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tooltip.Root open>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup><Part {...partProps} bind:ref /></Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`,
	}));

	const ArrowTooltip = svelte`
		<script lang="ts">
			let { arrowPadding, triggerWidth = 20 } = $props();
		</script>
		<div style="position: fixed; top: 0; left: 0">
			<Tooltip.Root open>
				<Tooltip.Trigger style="width: {triggerWidth}px; height: 20px">T</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner side="bottom" {arrowPadding}>
						<Tooltip.Popup style="width: 200px; height: 40px">
							<Tooltip.Arrow data-testid="arrow" style="width: 10px; height: 10px" />
						</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		</div>
	`;

	it('is hidden from assistive technology and mirrors the resolved side', async () => {
		await render(ArrowTooltip);

		const arrow = screen.getByTestId('arrow');

		expect(arrow).toHaveAttribute('aria-hidden', 'true');
		expect(arrow).toHaveAttribute('data-side', 'bottom');
		expect(arrow).toHaveAttribute('data-open');
	});

	it.skipIf(isJSDOM)('is marked uncentered when it cannot point at the anchor', async () => {
		await render(ArrowTooltip, { props: { arrowPadding: 40 } });

		expect(screen.getByTestId('arrow')).toHaveAttribute('data-uncentered');
	});

	it.skipIf(isJSDOM)('is not marked uncentered when it can point at the anchor', async () => {
		await render(ArrowTooltip, {
			props: { arrowPadding: 0, triggerWidth: 200 },
		});

		expect(screen.getByTestId('arrow')).not.toHaveAttribute('data-uncentered');
	});
});
