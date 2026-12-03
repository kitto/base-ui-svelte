// Ported from mui/base-ui packages/react/src/toolbar/group/ToolbarGroup.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Toolbar } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Toolbar.Group />', () => {
	const { render } = createRenderer();

	describeConformance(Toolbar.Group, () => ({
		refInstanceof: window.HTMLDivElement,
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
		it('renders a group', async () => {
			await render(
				svelte`
						<Toolbar.Root>
							<Toolbar.Group data-testid="group" />
						</Toolbar.Root>
				`,
			);

			expect(screen.getByTestId('group')).toBe(screen.getByRole('group'));
		});
	});

	describe('prop: disabled', () => {
		it('disables all toolbar items except links in the group', async () => {
			await render(
				svelte`
						<Toolbar.Root>
							<Toolbar.Group disabled>
								<Toolbar.Button />
								<Toolbar.Link href="https://base-ui.com">Link</Toolbar.Link>
								<Toolbar.Input defaultValue="" />
							</Toolbar.Group>
						</Toolbar.Root>
				`,
			);

			[screen.getByRole('button'), screen.getByRole('textbox')].forEach((toolbarItem) => {
				expect(toolbarItem).toHaveAttribute('aria-disabled', 'true');
				expect(toolbarItem).toHaveAttribute('data-disabled');
			});

			expect(screen.getByText('Link')).not.toHaveAttribute('data-disabled');
			expect(screen.getByText('Link')).not.toHaveAttribute('aria-disabled');
		});
	});
});
