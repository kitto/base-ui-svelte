// Ported from mui/base-ui packages/react/src/select/item-text/SelectItemText.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	svelte,
	within,
} from '../../utils/index.js';

describe('<Select.ItemText />', () => {
	const { render } = createRenderer();

	describeConformance(Select.ItemText, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open>
				<Select.Positioner>
					<Select.Item value=""><Part {...partProps} bind:ref /></Select.Item>
				</Select.Positioner>
			</Select.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Select.Item>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
							<Select.Root open>
								<Select.Positioner>
									<Select.ItemText />
								</Select.Positioner>
							</Select.Root>
					`,
				),
			).rejects.toThrow(
				'Base UI: SelectItemContext is missing. SelectItem parts must be placed within <Select.Item>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});


