// Ported from mui/base-ui packages/react/src/toolbar/link/ToolbarLink.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Toolbar } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Toolbar.Link />', () => {
	const { render } = createRenderer();

	describeConformance(Toolbar.Link, () => ({
		refInstanceof: window.HTMLAnchorElement,
		testRenderPropWith: 'a',
		render,
		wrapper: svelte`
			<script lang="ts">
				import TestToolbarContexts from './fixtures/TestToolbarContexts.svelte';
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<TestToolbarContexts>
				<Part {...partProps} bind:ref />
			</TestToolbarContexts>
		`,
	}));

	describe('ARIA attributes', () => {
		it('renders an anchor', async () => {
			await render(
				svelte`
						<Toolbar.Root>
							<Toolbar.Link data-testid="link" href="https://base-ui.com" />
						</Toolbar.Root>
				`,
			);

			expect(screen.getByTestId('link')).toBe(screen.getByRole('link'));
		});
	});
});
