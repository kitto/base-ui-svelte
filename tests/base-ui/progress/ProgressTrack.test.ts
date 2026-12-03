// Ported from mui/base-ui packages/react/src/progress/track/ProgressTrack.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Progress } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Progress.Track />', () => {
	const { render } = createRenderer();

	describeConformance(Progress.Track, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Progress.Root value={40}><Part {...partProps} bind:ref /></Progress.Root>
		`,
	}));
});
