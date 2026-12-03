// Ported from mui/base-ui packages/react/src/navigation-menu/backdrop/NavigationMenuBackdrop.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<NavigationMenu.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(NavigationMenu.Backdrop, () => ({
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
