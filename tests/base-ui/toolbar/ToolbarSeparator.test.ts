// Ported from mui/base-ui packages/react/src/toolbar/separator/ToolbarSeparator.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Toolbar } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Toolbar.Separator />', () => {
	const { render } = createRenderer();

	describeConformance(Toolbar.Separator, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<Toolbar.Root>
				<Part {...partProps} bind:ref />
			</Toolbar.Root>
		`,
	}));

	it.each([
		['horizontal', 'vertical'],
		['vertical', 'horizontal'],
	] as const)(
		'uses a %s separator in a %s toolbar',
		async (separatorOrientation, toolbarOrientation) => {
			await render(
				svelte`
						<script lang="ts">let { toolbarOrientation } = $props();</script>
						<Toolbar.Root orientation={toolbarOrientation}>
							<Toolbar.Separator />
						</Toolbar.Root>
				`,
				{ props: { toolbarOrientation } },
			);

			expect(screen.getByRole('separator')).toHaveAttribute(
				'aria-orientation',
				separatorOrientation,
			);
		},
	);

	it('allows its orientation to be overridden', async () => {
		await render(
			svelte`
					<Toolbar.Root orientation="horizontal">
						<Toolbar.Separator orientation="horizontal" />
					</Toolbar.Root>
			`,
		);

		expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
	});

	it('throws a descriptive error when rendered outside Toolbar.Root', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Toolbar.Separator />
			`),
			).rejects.toThrow(
				'Base UI: ToolbarRootContext is missing. Toolbar parts must be placed within <Toolbar.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
