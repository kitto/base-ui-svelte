// Ported from mui/base-ui packages/react/src/navigation-menu/portal/NavigationMenuPortal.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<NavigationMenu.Portal />', () => {
	const { render } = createRenderer();

	describeConformance(NavigationMenu.Portal, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<NavigationMenu.Root value="item">
    		<Part {...partProps} bind:ref />
    	</NavigationMenu.Root>
    `,
	}));
});
