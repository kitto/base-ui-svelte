// Ported from mui/base-ui packages/react/src/combobox/backdrop/ComboboxBackdrop.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Combobox.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root defaultOpen><Combobox.Portal><Part {...partProps} bind:ref /></Combobox.Portal></Combobox.Root>
		`,
	}));
});
