// Ported from mui/base-ui packages/react/src/navigation-menu/positioner/NavigationMenuPositioner.test.tsx @ v1.9.0
import { beforeEach, expect, vi, describe, it } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

const useNavigationMenuAnchorPositioningSpy = vi.hoisted(() => vi.fn());

vi.mock(
	'../../../src/base/react/navigation-menu/utils/useNavigationMenuAnchorPositioning.svelte.js',
	async () => {
		const actual = await vi.importActual<
			typeof import('../../../src/base/react/navigation-menu/utils/useNavigationMenuAnchorPositioning.svelte.js')
		>('../../../src/base/react/navigation-menu/utils/useNavigationMenuAnchorPositioning.svelte.js');

		return {
			...actual,
			useNavigationMenuAnchorPositioning: ((
				...args: Parameters<typeof actual.useNavigationMenuAnchorPositioning>
			) => {
				useNavigationMenuAnchorPositioningSpy(...args);
				return actual.useNavigationMenuAnchorPositioning(...args);
			}) satisfies typeof actual.useNavigationMenuAnchorPositioning,
		};
	},
);

describe('<NavigationMenu.Positioner />', () => {
	const { render } = createRenderer();

	beforeEach(() => {
		useNavigationMenuAnchorPositioningSpy.mockClear();
	});

	describeConformance(NavigationMenu.Positioner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<NavigationMenu.Root value="test">
    		<NavigationMenu.Portal>
    			<Part {...partProps} bind:ref />
    		</NavigationMenu.Portal>
    	</NavigationMenu.Root>
    `,
	}));

	it('uses the layout viewport', async () => {
		await render(
			svelte`
      	<NavigationMenu.Root value="test">
      		<NavigationMenu.Portal>
      			<NavigationMenu.Positioner />
      		</NavigationMenu.Portal>
      	</NavigationMenu.Root>
      `,
		);

		// PORT: the hook takes its parameters through a getter.
		expect(useNavigationMenuAnchorPositioningSpy.mock.lastCall?.[0]().shift).toEqual({
			rootBoundary: 'layoutViewport',
		});
	});

	it('throws a descriptive error when rendered outside <NavigationMenu.Portal>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
          	<NavigationMenu.Root value="test">
          		<NavigationMenu.Positioner />
          	</NavigationMenu.Root>
          `,
				),
			).rejects.toThrow('Base UI: <NavigationMenu.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});
});
