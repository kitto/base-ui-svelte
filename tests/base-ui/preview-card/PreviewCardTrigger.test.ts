// Ported from mui/base-ui packages/react/src/preview-card/trigger/PreviewCardTrigger.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<PreviewCard.Trigger />', () => {
	const { render } = createRenderer();

	describeConformance(PreviewCard.Trigger, () => ({
		refInstanceof: window.HTMLAnchorElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open><Part {...partProps} bind:ref /></PreviewCard.Root>
		`,
	}));

	it('throws without PreviewCard.Root or a handle', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<PreviewCard.Trigger />`)).rejects.toThrow(
				'Base UI: <PreviewCard.Trigger> must be either used within a <PreviewCard.Root> component or provided with a handle.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
