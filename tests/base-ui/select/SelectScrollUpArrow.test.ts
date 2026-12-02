// Ported from mui/base-ui packages/react/src/select/scroll-up-arrow/SelectScrollUpArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.ScrollUpArrow />', () => {
	const { render } = createRenderer();

	describeConformance(Select.ScrollUpArrow, () => ({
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


