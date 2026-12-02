// Ported from mui/base-ui packages/react/src/tooltip/portal/TooltipPortal.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Tooltip } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Tooltip.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(Tooltip.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tooltip.Root open><Part {...partProps} bind:ref /></Tooltip.Root>
		`,
	}));

	describe('prop: keepMounted', () => {
		const ClosedTooltip = svelte`
			<script lang="ts">let { keepMounted } = $props();</script>
			<Tooltip.Root>
				<Tooltip.Trigger>Trigger</Tooltip.Trigger>
				<Tooltip.Portal {keepMounted}>
					<Tooltip.Positioner>
						<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`;

		it('renders the closed popup as hidden instead of unmounting it', async () => {
			await render(ClosedTooltip, { props: { keepMounted: true } });

			expect(screen.getByTestId('popup')).toBeInaccessible();
		});

		it('unmounts the closed popup by default', async () => {
			await render(ClosedTooltip);

			expect(screen.queryByTestId('popup')).toBe(null);
		});
	});
});
