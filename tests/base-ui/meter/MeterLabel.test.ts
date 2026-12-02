// Ported from mui/base-ui packages/react/src/meter/label/MeterLabel.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Meter } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	screen,
	svelte,
} from '../../utils/index.js';

describe('<Meter.Label />', () => {
	const { render } = createRenderer();

	describeConformance(Meter.Label, () => ({
		render,
		refInstanceof: window.HTMLSpanElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Meter.Root value={50}><Part {...partProps} bind:ref /></Meter.Root>
		`,
	}));

	it('updates and clears the meter label association', async () => {
		await render(svelte`
			<script lang="ts">
				let labelId = $state('label-a');
				let showLabel = $state(true);
			</script>
			<Meter.Root value={50}>
				{#if showLabel}<Meter.Label id={labelId}>Battery level</Meter.Label>{/if}
			</Meter.Root>
			<button type="button" onclick={() => (labelId = 'label-b')}>Change id</button>
			<button type="button" onclick={() => (showLabel = false)}>Remove label</button>
		`);

		const meter = screen.getByRole('meter');
		expect(meter).toHaveAttribute('aria-labelledby', 'label-a');

		await fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
		expect(meter).toHaveAttribute('aria-labelledby', 'label-b');

		await fireEvent.click(screen.getByRole('button', { name: 'Remove label' }));
		expect(meter).not.toHaveAttribute('aria-labelledby');
	});

	it('throws a descriptive error when rendered outside <Meter.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Meter.Label />`)).rejects.toThrow(
				'Base UI: MeterRootContext is missing. Meter parts must be placed within <Meter.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
