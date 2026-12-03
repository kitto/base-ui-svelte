// Ported from mui/base-ui packages/react/src/navigation-menu/viewport/NavigationMenuViewport.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<NavigationMenu.Viewport />', () => {
	const { render } = createRenderer();

	describeConformance(NavigationMenu.Viewport, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<NavigationMenu.Root>
    		<Part {...partProps} bind:ref />
    	</NavigationMenu.Root>
    `,
	}));
});
