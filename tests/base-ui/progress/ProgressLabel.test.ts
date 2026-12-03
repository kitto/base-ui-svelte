// Ported from mui/base-ui packages/react/src/progress/label/ProgressLabel.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Progress } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	screen,
	svelte,
} from '../../utils/index.js';

describe('<Progress.Label />', () => {
	const { render } = createRenderer();

	describeConformance(Progress.Label, () => ({
		render,
		refInstanceof: window.HTMLSpanElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Progress.Root value={40}><Part {...partProps} bind:ref /></Progress.Root>
		`,
	}));

	it('updates and clears the progress bar label association', async () => {
		await render(svelte`
			<script lang="ts">
				let labelId = $state('label-a');
				let showLabel = $state(true);
			</script>
			<Progress.Root value={40}>
				{#if showLabel}<Progress.Label id={labelId}>Upload progress</Progress.Label>{/if}
			</Progress.Root>
			<button type="button" onclick={() => (labelId = 'label-b')}>Change id</button>
			<button type="button" onclick={() => (showLabel = false)}>Remove label</button>
		`);

		const progressbar = screen.getByRole('progressbar');
		expect(progressbar).toHaveAttribute('aria-labelledby', 'label-a');

		await fireEvent.click(screen.getByRole('button', { name: 'Change id' }));
		expect(progressbar).toHaveAttribute('aria-labelledby', 'label-b');

		await fireEvent.click(screen.getByRole('button', { name: 'Remove label' }));
		expect(progressbar).not.toHaveAttribute('aria-labelledby');
	});

	it('throws a descriptive error when rendered outside <Progress.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Progress.Label />`)).rejects.toThrow(
				'Base UI: ProgressRootContext is missing. Progress parts must be placed within <Progress.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
