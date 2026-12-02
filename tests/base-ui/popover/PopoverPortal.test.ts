// Ported from mui/base-ui packages/react/src/popover/portal/PopoverPortal.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Popover } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Popover.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open><Part {...partProps} bind:ref /></Popover.Root>
		`,
	}));
});
