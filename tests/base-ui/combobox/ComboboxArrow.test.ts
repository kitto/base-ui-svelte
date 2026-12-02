// Ported from mui/base-ui packages/react/src/combobox/arrow/ComboboxArrow.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Combobox.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root defaultOpen><Combobox.Portal><Combobox.Positioner><Part {...partProps} bind:ref /></Combobox.Positioner></Combobox.Portal></Combobox.Root>
		`,
	}));
});
