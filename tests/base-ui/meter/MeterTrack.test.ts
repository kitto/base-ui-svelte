// Ported from mui/base-ui packages/react/src/meter/track/MeterTrack.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Meter } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Meter.Track />', () => {
	const { render } = createRenderer();

	describeConformance(Meter.Track, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Meter.Root value={30}><Part {...partProps} bind:ref /></Meter.Root>
		`,
	}));
});
