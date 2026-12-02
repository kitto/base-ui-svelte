// Ported from mui/base-ui packages/react/src/popover/title/PopoverTitle.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Popover.Title />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Title, () => ({
		refInstanceof: window.HTMLHeadingElement,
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

	it('labels the popup element with its id', async () => {
		await render(svelte`
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup>
							<Popover.Title>Title</Popover.Title>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		const id = document.querySelector('h2')?.id;
		expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', id);
	});
});
