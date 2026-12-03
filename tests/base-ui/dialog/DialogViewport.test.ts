// Ported from mui/base-ui packages/react/src/dialog/viewport/DialogViewport.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Dialog } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Dialog.Viewport />', () => {
	const { render } = createRenderer();

	describeConformance(Dialog.Viewport, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Dialog.Root open modal={false}>
				<Dialog.Portal>
					<Part {...partProps} bind:ref />
					<Dialog.Popup />
				</Dialog.Portal>
			</Dialog.Root>
		`,
	}));

	it('renders only when the dialog is mounted by default', async () => {
		const App = svelte`
			<script lang="ts">let open = $state(false);</script>
			<Dialog.Root {open} onOpenChange={(value) => (open = value)} modal={false}>
				<Dialog.Trigger>Open</Dialog.Trigger>
				<Dialog.Portal>
					<Dialog.Viewport data-testid="viewport">
						<Dialog.Popup data-testid="popup">Content</Dialog.Popup>
					</Dialog.Viewport>
				</Dialog.Portal>
			</Dialog.Root>
		`;

		const { user } = await render(App);

		expect(screen.queryByTestId('viewport')).toBe(null);

		await user.click(screen.getByText('Open'));

		expect(screen.getByTestId('viewport')).not.toBe(null);
		expect(screen.getByTestId('viewport')).toContain(screen.getByTestId('popup'));
	});

	it('stays mounted when used within a keepMounted portal', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { open } = $props();</script>
				<Dialog.Root {open} modal={false}>
					<Dialog.Portal keepMounted>
						<Dialog.Viewport data-testid="viewport">
							<Dialog.Popup>Content</Dialog.Popup>
						</Dialog.Viewport>
					</Dialog.Portal>
				</Dialog.Root>
			`,
			{ props: { open: true } },
		);

		expect(screen.getByTestId('viewport')).not.toBe(null);

		await setProps({ open: false });

		expect(screen.getByTestId('viewport')).not.toBe(null);
	});
});
