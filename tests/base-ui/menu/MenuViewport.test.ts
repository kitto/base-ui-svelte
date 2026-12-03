// Ported from mui/base-ui packages/react/src/menu/viewport/MenuViewport.test.tsx @ v1.9.0
import { describe } from 'vitest';
import { Menu } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
	viewportConformanceTests,
} from '../../utils/index.js';

describe('<Menu.Viewport />', () => {
	const { render } = createRenderer();

	describeConformance(Menu.Viewport, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open>
				<Menu.Trigger>Trigger</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup><Part {...partProps} bind:ref /></Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
	}));

	viewportConformanceTests({
		render,
		openOn: 'click',
		createComponent: svelte`
			<script lang="ts">
				let { root, triggers, portal, positioner, popup, viewport, renderContent } = $props();
			</script>
			<Menu.Root {...root}>
				{#snippet children({ payload })}
					{#each triggers as { key, children: label, ...triggerProps }, index (key ?? index)}
						<Menu.Trigger {...triggerProps}>{label}</Menu.Trigger>
					{/each}
					<Menu.Portal {...portal}>
						<Menu.Positioner {...positioner}>
							<Menu.Popup {...popup}>
								<Menu.Viewport {...viewport}>{@render renderContent(payload)}</Menu.Viewport>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				{/snippet}
			</Menu.Root>
		`,
	});
});
