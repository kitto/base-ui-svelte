// Ported from mui/base-ui packages/react/src/popover/description/PopoverDescription.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Popover.Description />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Description, () => ({
		refInstanceof: window.HTMLParagraphElement,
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

	it('describes the popup element with its id', async () => {
		await render(svelte`
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup>
							<Popover.Description>Title</Popover.Description>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`);

		const id = document.querySelector('p')?.id;
		expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', id);
	});
});
