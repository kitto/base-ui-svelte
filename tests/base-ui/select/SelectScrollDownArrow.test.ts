// Ported from mui/base-ui packages/react/src/select/scroll-down-arrow/SelectScrollDownArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.ScrollDownArrow />', () => {
	const { render } = createRenderer();

	describeConformance(Select.ScrollDownArrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open>
				<Select.Positioner><Part keepMounted {...partProps} bind:ref /></Select.Positioner>
			</Select.Root>
		`,
	}));
});


