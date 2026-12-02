// Ported from mui/base-ui packages/react/src/dialog/trigger/DialogTrigger.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Dialog } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Dialog.Trigger />', () => {
	const { render } = createRenderer();

	describeConformance(Dialog.Trigger, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Dialog.Root open modal={false}><Part {...partProps} bind:ref /></Dialog.Root>
		`,
	}));

	it('throws a descriptive error without a root or handle', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Dialog.Trigger />`)).rejects.toThrow(
				'Base UI: <Dialog.Trigger> must be used within <Dialog.Root> or provided with a handle.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe('prop: disabled', () => {
		it('disables the dialog', async () => {
			const { user } = await render(svelte`
				<Dialog.Root modal={false}>
					<Dialog.Trigger disabled />
					<Dialog.Portal>
						<Dialog.Backdrop />
						<Dialog.Popup>
							<Dialog.Title>title text</Dialog.Title>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`);

			const trigger = screen.getByRole('button');
			expect(trigger).toHaveAttribute('disabled');
			expect(trigger).toHaveAttribute('data-disabled');

			await user.click(trigger);
			expect(screen.queryByText('title text')).toBe(null);

			await user.keyboard('[Tab]');
			expect(document.activeElement).not.toBe(trigger);
		});

		it('custom element', async () => {
			const { user } = await render(svelte`
				<Dialog.Root modal={false}>
					<Dialog.Trigger disabled render="span" nativeButton={false} />
					<Dialog.Portal>
						<Dialog.Backdrop />
						<Dialog.Popup>
							<Dialog.Title>title text</Dialog.Title>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`);

			const trigger = screen.getByRole('button');
			expect(trigger).not.toHaveAttribute('disabled');
			expect(trigger).toHaveAttribute('data-disabled');
			expect(trigger).toHaveAttribute('aria-disabled', 'true');

			await user.click(trigger);
			expect(screen.queryByText('title text')).toBe(null);

			await user.keyboard('[Tab]');
			expect(document.activeElement).not.toBe(trigger);
		});
	});
});
