// Ported from mui/base-ui packages/react/src/select/arrow/SelectArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(Select.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open>
				<Select.Positioner alignItemWithTrigger={false}><Part {...partProps} bind:ref /></Select.Positioner>
			</Select.Root>
		`,
	}));
});


