// Ported from mui/base-ui packages/react/src/combobox/item/ComboboxItemContext.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../utils/index.js';

describe('ComboboxItemContext', () => {
	const { render } = createRenderer();

	it('throws a descriptive error when used outside <Combobox.Item>', async () => {
		const Consumer = svelte`
			<script lang="ts">
				import { useComboboxItemContext } from '../../../src/base/react/combobox/item/ComboboxItemContext.js';
				useComboboxItemContext();
			</script>
		`;

		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Consumer)).rejects.toThrow(
				'Base UI: ComboboxItemContext is missing. ComboboxItem parts must be placed within <Combobox.Item>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
