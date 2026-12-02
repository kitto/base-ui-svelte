// Ported from mui/base-ui packages/react/src/select/icon/SelectIcon.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
} from '../../utils/index.js';

describe('<Select.Icon />', () => {
	const { render } = createRenderer();

	describeConformance(Select.Icon, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open><Part {...partProps} bind:ref /></Select.Root>
		`,
	}));
});


