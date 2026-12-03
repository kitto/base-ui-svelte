// Ported from mui/base-ui packages/react/src/popover/title/PopoverTitle.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';
import KeyedTitlePopover from './fixtures/KeyedTitlePopover.svelte';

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

	// Svelte-only: a keyed replacement mounts before the outgoing branch's outro ends, and the
	// outgoing Title's cleanup must not clear the id the replacement registered. Chromium only:
	// jsdom has no `element.animate`, which Svelte's transitions run on.
	it.skipIf(isJSDOM)(
		'keeps the label when a keyed replacement with the same id outlives an outro',
		async () => {
			const { user } = await render(KeyedTitlePopover);
			const popup = screen.getByRole('dialog');
			expect(popup).toHaveAttribute('aria-labelledby', 'title');
			expect(popup).toHaveAttribute('aria-describedby', 'description');

			await user.click(screen.getByRole('button', { name: 'Change labels' }));
			await waitFor(() => expect(screen.queryByText('Title 1')).toBe(null));

			expect(popup).toHaveAttribute('aria-labelledby', 'title');
			expect(popup).toHaveAttribute('aria-describedby', 'description');
		},
	);
});
