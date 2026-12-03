// Ported from mui/base-ui packages/react/src/fieldset/legend/FieldsetLegend.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Fieldset } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Fieldset.Legend />', () => {
	const { render } = createRenderer();

	describeConformance(Fieldset.Legend, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Fieldset.Root><Part {...partProps} bind:ref /></Fieldset.Root>
		`,
	}));

	it('should set aria-labelledby on the fieldset automatically', async () => {
		await render(svelte`
			<Fieldset.Root>
				<Fieldset.Legend data-testid="legend">Legend</Fieldset.Legend>
			</Fieldset.Root>
		`);

		expect(screen.getByRole('group')).toHaveAttribute(
			'aria-labelledby',
			screen.getByTestId('legend').id,
		);
	});

	it('should set aria-labelledby on the fieldset with custom id', async () => {
		await render(svelte`
			<Fieldset.Root>
				<Fieldset.Legend id="legend-id" />
			</Fieldset.Root>
		`);

		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-id');
	});

	it('reflects the disabled state', async () => {
		await render(svelte`
			<Fieldset.Root disabled>
				<Fieldset.Legend data-testid="legend">Legend</Fieldset.Legend>
			</Fieldset.Root>
		`);

		expect(screen.getByTestId('legend')).toHaveAttribute('data-disabled');
	});

	it('updates and clears the legend association', async () => {
		await render(svelte`
			<script lang="ts">
				let legendId = $state('legend-a');
				let showLegend = $state(true);
			</script>
			<Fieldset.Root>
				{#if showLegend}
					<Fieldset.Legend id={legendId}>Legend</Fieldset.Legend>
				{/if}
			</Fieldset.Root>
			<button type="button" onclick={() => (legendId = 'legend-b')}>Change id</button>
			<button type="button" onclick={() => (showLegend = false)}>Remove legend</button>
		`);

		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-a');
		fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-b');
		fireEvent.click(screen.getByRole('button', { name: 'Remove legend' }));
		expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
	});

	it('throws a descriptive error when rendered outside <Fieldset.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Fieldset.Legend />`)).rejects.toThrow(
				'Base UI: FieldsetRootContext is missing. Fieldset parts must be placed within <Fieldset.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('does not set `aria-labelledby` during SSR when legend is absent', () => {
		renderToString(svelte`<Fieldset.Root data-testid="fieldset" />`);

		expect(screen.getByTestId('fieldset')).not.toHaveAttribute('aria-labelledby');
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('sets `aria-labelledby` after hydration without a custom legend id', async () => {
		const { hydrate } = renderToString(svelte`
			<Fieldset.Root data-testid="fieldset">
				<Fieldset.Legend data-testid="legend">Legend</Fieldset.Legend>
			</Fieldset.Root>
		`);

		const fieldset = screen.getByTestId('fieldset');
		const legend = screen.getByTestId('legend');

		expect(legend.id).not.toBe('');
		expect(fieldset).not.toHaveAttribute('aria-labelledby');

		hydrate();

		await waitFor(() => {
			expect(screen.getByTestId('fieldset')).toHaveAttribute('aria-labelledby', legend.id);
		});
	});

	// Svelte: a keyed swap with an outro mounts the new legend before the old one's cleanup runs.
	// jsdom runs no outro, so the swap is never concurrent there.
	it.skipIf(isJSDOM)('keeps a keyed replacement legend with the same id registered', async () => {
		const { user } = await render(svelte`
			<script lang="ts">
				import { fade } from 'svelte/transition';
				let version = $state(0);
			</script>
			<Fieldset.Root>
				{#key version}
					<div out:fade={{ duration: 100 }}>
						<Fieldset.Legend id="legend-id">Legend</Fieldset.Legend>
					</div>
				{/key}
			</Fieldset.Root>
			<button type="button" onclick={() => (version += 1)}>Replace</button>
		`);

		await user.click(screen.getByRole('button', { name: 'Replace' }));
		await waitFor(() => expect(screen.getAllByText('Legend')).toHaveLength(1));

		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', 'legend-id');
	});
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped tests above
// call it.
function renderToString(
	_component: unknown,
	_options?: unknown,
): { hydrate: () => void; container: HTMLElement } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
