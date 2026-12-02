// Ported from mui/base-ui packages/react/src/popover/viewport/PopoverViewport.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Popover } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
	viewportConformanceTests,
} from '../../utils/index.js';

describe('<Popover.Viewport />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Viewport, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup><Part {...partProps} bind:ref /></Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
	}));

	viewportConformanceTests({
		render,
		openOn: 'click',
		createComponent: svelte`
			<script lang="ts">
				let { root, triggers, portal, positioner, popup, viewport, renderContent } = $props();
			</script>
			<Popover.Root {...root}>
				{#snippet children({ payload })}
					{#each triggers as { key, children: label, ...triggerProps }, index (key ?? index)}
						<Popover.Trigger {...triggerProps}>{label}</Popover.Trigger>
					{/each}
					<Popover.Portal {...portal}>
						<Popover.Positioner {...positioner}>
							<Popover.Popup {...popup}>
								<Popover.Viewport {...viewport}>{@render renderContent(payload)}</Popover.Viewport>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				{/snippet}
			</Popover.Root>
		`,
	});
});
