// Ported from mui/base-ui packages/react/src/navigation-menu/popup/NavigationMenuPopup.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<NavigationMenu.Popup />', () => {
	const { render } = createRenderer();

	describeConformance(NavigationMenu.Popup, () => ({
		refInstanceof: window.HTMLElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<NavigationMenu.Root value="test">
    		<NavigationMenu.Portal>
    			<NavigationMenu.Positioner>
    				<Part {...partProps} bind:ref />
    			</NavigationMenu.Positioner>
    		</NavigationMenu.Portal>
    	</NavigationMenu.Root>
    `,
	}));
});
