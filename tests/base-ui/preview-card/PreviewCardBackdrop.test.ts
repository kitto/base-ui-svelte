// Ported from mui/base-ui packages/react/src/preview-card/backdrop/PreviewCardBackdrop.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte, waitFor } from '../../utils/index.js';

describe('<PreviewCard.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(PreviewCard.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open><Part {...partProps} bind:ref /></PreviewCard.Root>
		`,
	}));

	it('sets `pointer-events: none` style', async () => {
		const { user } = await render(svelte`
			<PreviewCard.Root>
				<PreviewCard.Trigger delay={0} closeDelay={0}>Open</PreviewCard.Trigger>
				<PreviewCard.Portal>
					<PreviewCard.Backdrop data-testid="backdrop" />
					<PreviewCard.Positioner>
						<PreviewCard.Popup />
					</PreviewCard.Positioner>
				</PreviewCard.Portal>
			</PreviewCard.Root>
		`);

		await user.hover(screen.getByText('Open'));

		await waitFor(() => {
			expect(screen.getByTestId('backdrop').style.pointerEvents).toBe('none');
		});
	});
});
