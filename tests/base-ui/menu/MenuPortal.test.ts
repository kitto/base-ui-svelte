// Ported from mui/base-ui packages/react/src/menu/portal/MenuPortal.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Menu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Menu.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root><Part keepMounted {...partProps} bind:ref /></Menu.Root>
		`,
	}));
});
