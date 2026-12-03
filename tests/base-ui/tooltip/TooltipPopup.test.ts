// Ported from mui/base-ui packages/react/src/tooltip/popup/TooltipPopup.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Tooltip } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Tooltip.Popup />', () => {
	const { render } = createRenderer();

	describeConformance(Tooltip.Popup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tooltip.Root open>
				<Tooltip.Portal>
					<Tooltip.Positioner><Part {...partProps} bind:ref /></Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`,
	}));

	it('should render the children', async () => {
		await render(svelte`
			<Tooltip.Root open>
				<Tooltip.Portal>
					<Tooltip.Positioner>
						<Tooltip.Popup>Content</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`);

		expect(screen.getByText('Content')).not.toBe(null);
	});

	it('throws a descriptive error when rendered outside <Tooltip.Positioner>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Tooltip.Root open>
						<Tooltip.Portal>
							<Tooltip.Popup />
						</Tooltip.Portal>
					</Tooltip.Root>
				`),
			).rejects.toThrow(
				'Base UI: TooltipPositionerContext is missing. TooltipPositioner parts must be placed within <Tooltip.Positioner>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
