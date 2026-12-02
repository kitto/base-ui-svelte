// Ported from mui/base-ui packages/react/src/select/label/SelectLabel.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.Label />', () => {
	const { render } = createRenderer();

	describeConformance(Select.Label, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root>
				<Part {...partProps} bind:ref />
				<Select.Trigger />
				<Select.Portal>
					<Select.Positioner />
				</Select.Portal>
			</Select.Root>
		`,
	}));
});


