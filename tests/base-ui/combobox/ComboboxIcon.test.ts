// Ported from mui/base-ui packages/react/src/combobox/icon/ComboboxIcon.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Combobox.Icon />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Icon, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root open><Part {...partProps} bind:ref /></Combobox.Root>
		`,
	}));
});
