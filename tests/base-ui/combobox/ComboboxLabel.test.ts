// Ported from mui/base-ui packages/react/src/combobox/label/ComboboxLabel.test.tsx @ v1.9.0
// Svelte has no `React.captureOwnerStack`, so the tests that stub it check only the warning itself.
import { expect, vi, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, isJSDOM, svelte } from '../../utils/index.js';

describe('<Combobox.Label />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Label, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root>
				<Part {...partProps} bind:ref />
				<Combobox.Trigger>Open</Combobox.Trigger>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Input />
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`,
	}));

	it('warns without relying on React.captureOwnerStack when labeling an external input', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await render(svelte`
				<Combobox.Root>
					<Combobox.Label>Fruit</Combobox.Label>
					<Combobox.Input />
				</Combobox.Root>
			`);

			expect(errorSpy).toHaveBeenCalledWith(
				expect.stringContaining('<Combobox.Label> labels <Combobox.Trigger> only.'),
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it.skipIf(!isJSDOM)('does not run the development warning in production', async () => {
		const nodeEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = 'production';
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await render(svelte`
				<Combobox.Root>
					<Combobox.Label>Fruit</Combobox.Label>
					<Combobox.Input />
				</Combobox.Root>
			`);

			expect(errorSpy).not.toHaveBeenCalled();
		} finally {
			errorSpy.mockRestore();
			process.env.NODE_ENV = nodeEnv;
		}
	});
});
