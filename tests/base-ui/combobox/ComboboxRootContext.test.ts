// Ported from mui/base-ui packages/react/src/combobox/root/ComboboxRootContext.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../utils/index.js';

describe('ComboboxRootContext', () => {
	const { render } = createRenderer();

	const cases = [
		{
			name: 'useComboboxRootContext',
			Consumer: svelte`
				<script lang="ts">
					import { useComboboxRootContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
					useComboboxRootContext();
				</script>
			`,
			message:
				'Base UI: ComboboxRootContext is missing. Combobox parts must be placed within <Combobox.Root>.',
		},
		{
			name: 'useComboboxFloatingContext',
			Consumer: svelte`
				<script lang="ts">
					import { useComboboxFloatingContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
					useComboboxFloatingContext();
				</script>
			`,
			message:
				'Base UI: ComboboxFloatingContext is missing. Combobox parts must be placed within <Combobox.Root>.',
		},
		{
			name: 'useComboboxDerivedItemsContext',
			Consumer: svelte`
				<script lang="ts">
					import { useComboboxDerivedItemsContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
					useComboboxDerivedItemsContext();
				</script>
			`,
			message:
				'Base UI: ComboboxItemsContext is missing. Combobox parts must be placed within <Combobox.Root>.',
		},
	];

	it.each(cases)('$name throws when its provider is missing', async ({ Consumer, message }) => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Consumer)).rejects.toThrow(message);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
