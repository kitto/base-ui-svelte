// Ported from mui/base-ui packages/react/src/select/list/SelectList.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.List />', () => {
	const { render } = createRenderer();

	describeConformance(Select.List, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open>
				<Select.Portal>
					<Select.Positioner>
						<Select.Popup><Part {...partProps} bind:ref /></Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
		`,
	}));
});


