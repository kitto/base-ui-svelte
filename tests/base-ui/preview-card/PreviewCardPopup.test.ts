// Ported from mui/base-ui packages/react/src/preview-card/popup/PreviewCardPopup.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<PreviewCard.Popup />', () => {
	const { render } = createRenderer();

	describeConformance(PreviewCard.Popup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open>
				<PreviewCard.Portal>
					<PreviewCard.Positioner><Part {...partProps} bind:ref /></PreviewCard.Positioner>
				</PreviewCard.Portal>
			</PreviewCard.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <PreviewCard.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<PreviewCard.Popup />`)).rejects.toThrow(
				'Base UI: PreviewCardRootContext is missing. PreviewCard parts must be placed within <PreviewCard.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('throws a descriptive error when rendered outside <PreviewCard.Positioner>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<PreviewCard.Root open>
						<PreviewCard.Portal>
							<PreviewCard.Popup />
						</PreviewCard.Portal>
					</PreviewCard.Root>
				`),
			).rejects.toThrow(
				'Base UI: PreviewCardPositionerContext is missing. PreviewCardPositioner parts must be placed within <PreviewCard.Positioner>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('should render the children', async () => {
		await render(svelte`
			<PreviewCard.Root open>
				<PreviewCard.Portal>
					<PreviewCard.Positioner>
						<PreviewCard.Popup>Content</PreviewCard.Popup>
					</PreviewCard.Positioner>
				</PreviewCard.Portal>
			</PreviewCard.Root>
		`);

		expect(screen.getByText('Content')).not.toBe(null);
	});
});
