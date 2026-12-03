// Ported from mui/base-ui packages/react/src/tooltip/positioner/TooltipPositioner.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Tooltip } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	positionerConformanceTests,
	svelte,
} from '../../utils/index.js';

describe('<Tooltip.Positioner />', () => {
	const { render } = createRenderer();

	describeConformance(Tooltip.Positioner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Tooltip.Root open>
				<Tooltip.Portal><Part {...partProps} bind:ref /></Tooltip.Portal>
			</Tooltip.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Tooltip.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Tooltip.Positioner />`)).rejects.toThrow(
				'Base UI: TooltipRootContext is missing. Tooltip parts must be placed within <Tooltip.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('throws a descriptive error when rendered outside <Tooltip.Portal>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Tooltip.Root open>
						<Tooltip.Positioner />
					</Tooltip.Root>
				`),
			).rejects.toThrow('Base UI: <Tooltip.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});

	positionerConformanceTests({
		render,
		viewport: true,
		outsidePressCloses: true,
		createComponent: svelte`
			<script lang="ts">let { root, trigger, positioner, popup, viewport } = $props();</script>
			<Tooltip.Root {...root}>
				<Tooltip.Trigger {...trigger} render="div">Trigger</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner {...positioner}>
						<Tooltip.Popup {...popup}>
							{#if viewport}<Tooltip.Viewport>Popup</Tooltip.Viewport>{:else}Popup{/if}
						</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		`,
	});
});
