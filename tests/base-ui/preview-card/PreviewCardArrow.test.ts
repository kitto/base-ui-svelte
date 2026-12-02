// Ported from mui/base-ui packages/react/src/preview-card/arrow/PreviewCardArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<PreviewCard.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(PreviewCard.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open>
				<PreviewCard.Portal>
					<PreviewCard.Positioner>
						<PreviewCard.Popup><Part {...partProps} bind:ref /></PreviewCard.Popup>
					</PreviewCard.Positioner>
				</PreviewCard.Portal>
			</PreviewCard.Root>
		`,
	}));
});
