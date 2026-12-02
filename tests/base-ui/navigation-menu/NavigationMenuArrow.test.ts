// Ported from mui/base-ui packages/react/src/navigation-menu/arrow/NavigationMenuArrow.test.tsx @ v1.9.0
import { vi, describe, it, expect } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<NavigationMenu.Arrow />', () => {
	const { render } = createRenderer();

	describeConformance(NavigationMenu.Arrow, () => ({
		refInstanceof: window.HTMLDivElement,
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

	it('throws a descriptive error when rendered outside <NavigationMenu.Positioner>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
          	<NavigationMenu.Root>
          		<NavigationMenu.Arrow />
          	</NavigationMenu.Root>
          `,
				),
			).rejects.toThrow(
				'Base UI: NavigationMenuPositionerContext is missing. NavigationMenuPositioner parts must be placed within <NavigationMenu.Positioner>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
