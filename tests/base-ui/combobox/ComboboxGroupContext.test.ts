// Ported from mui/base-ui packages/react/src/combobox/group/ComboboxGroupContext.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../utils/index.js';

describe('ComboboxGroupContext', () => {
	const { render } = createRenderer();

	it('throws a descriptive error when used outside <Combobox.Group>', async () => {
		const Consumer = svelte`
			<script lang="ts">
				import { useComboboxGroupContext } from '../../../src/base/react/combobox/group/ComboboxGroupContext.js';
				useComboboxGroupContext();
			</script>
		`;

		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Consumer)).rejects.toThrow(
				'Base UI: ComboboxGroupContext is missing. ComboboxGroup parts must be placed within <Combobox.Group>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
