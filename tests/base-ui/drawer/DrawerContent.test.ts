// Ported from mui/base-ui packages/react/src/drawer/content/DrawerContent.test.tsx @ v1.9.0
import { describe, expect, it } from 'vitest';
import { Drawer } from '../../../src/index.js';
import { screen } from '../../utils/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<Drawer.Content />', () => {
	const { render } = createRenderer();

	describeConformance(Drawer.Content, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Drawer.Root open>
    		<Drawer.Portal>
    			<Drawer.Viewport>
    				<Drawer.Popup>
    					<Part {...partProps} bind:ref />
    				</Drawer.Popup>
    			</Drawer.Viewport>
    		</Drawer.Portal>
    	</Drawer.Root>
    `,
	}));

	it('does not add public swipe-ignore attributes', async () => {
		await render(
			svelte`
      	<Drawer.Root open>
      		<Drawer.Portal>
      			<Drawer.Viewport>
      				<Drawer.Popup>
      					<Drawer.Content data-testid="content">Content</Drawer.Content>
      				</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
		);

		expect(screen.getByTestId('content')).not.toHaveAttribute('data-swipe-ignore');
		expect(screen.getByTestId('content')).not.toHaveAttribute('data-base-ui-swipe-ignore');
	});
});
