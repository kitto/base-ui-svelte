// Ported from mui/base-ui packages/react/src/preview-card/viewport/PreviewCardViewport.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
	viewportConformanceTests,
} from '../../utils/index.js';

describe('<PreviewCard.Viewport />', () => {
	const { render } = createRenderer();

	describeConformance(PreviewCard.Viewport, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open>
				<PreviewCard.Trigger>Trigger</PreviewCard.Trigger>
				<PreviewCard.Portal>
					<PreviewCard.Positioner>
						<PreviewCard.Popup><Part {...partProps} bind:ref /></PreviewCard.Popup>
					</PreviewCard.Positioner>
				</PreviewCard.Portal>
			</PreviewCard.Root>
		`,
	}));

	viewportConformanceTests({
		render,
		openOn: 'focus',
		createComponent: svelte`
			<script lang="ts">
				let { root, triggers, portal, positioner, popup, viewport, renderContent } = $props();
			</script>
			<PreviewCard.Root {...root}>
				{#snippet children({ payload })}
					{#each triggers as { key, children: label, ...triggerProps }, index (key ?? index)}
						<PreviewCard.Trigger href="#" delay={0} {...triggerProps}>{label}</PreviewCard.Trigger>
					{/each}
					<PreviewCard.Portal {...portal}>
						<PreviewCard.Positioner {...positioner}>
							<PreviewCard.Popup {...popup}>
								<PreviewCard.Viewport {...viewport}>{@render renderContent(payload)}</PreviewCard.Viewport>
							</PreviewCard.Popup>
						</PreviewCard.Positioner>
					</PreviewCard.Portal>
				{/snippet}
			</PreviewCard.Root>
		`,
	});

	it('throws a descriptive error when rendered outside <PreviewCard.Positioner>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<PreviewCard.Root open>
						<PreviewCard.Portal>
							<PreviewCard.Viewport />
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
});
