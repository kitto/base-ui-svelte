// Ported from mui/base-ui packages/react/src/select/backdrop/SelectBackdrop.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(Select.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open><Part {...partProps} bind:ref /></Select.Root>
		`,
	}));
});


