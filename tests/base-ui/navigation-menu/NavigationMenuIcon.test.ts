// Ported from mui/base-ui packages/react/src/navigation-menu/icon/NavigationMenuIcon.test.tsx @ v1.9.0
import { vi, describe, it, expect } from 'vitest';
import { NavigationMenu } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';

describe('<NavigationMenu.Icon />', () => {
	const { render } = createRenderer();

	describeConformance(NavigationMenu.Icon, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<NavigationMenu.Root>
    		<NavigationMenu.Item>
    			<Part {...partProps} bind:ref />
    		</NavigationMenu.Item>
    	</NavigationMenu.Root>
    `,
	}));

	it('throws a descriptive error when rendered outside <NavigationMenu.Item>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
          	<NavigationMenu.Root>
          		<NavigationMenu.Icon />
          	</NavigationMenu.Root>
          `,
				),
			).rejects.toThrow(
				'Base UI: NavigationMenuItem parts must be used within a <NavigationMenu.Item>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
