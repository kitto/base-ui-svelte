// Ported from mui/base-ui packages/react/src/preview-card/portal/PreviewCardPortal.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<PreviewCard.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(PreviewCard.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open><Part {...partProps} keepMounted bind:ref /></PreviewCard.Root>
		`,
	}));
});
