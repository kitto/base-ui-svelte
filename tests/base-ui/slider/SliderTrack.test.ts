// Ported from mui/base-ui packages/react/src/slider/track/SliderTrack.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Slider } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Slider.Track />', () => {
	const { render } = createRenderer();

	describeConformance(Slider.Track, () => ({
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<Slider.Root>
				<Part {...partProps} bind:ref />
			</Slider.Root>
		`,
		refInstanceof: window.HTMLDivElement,
	}));
});
