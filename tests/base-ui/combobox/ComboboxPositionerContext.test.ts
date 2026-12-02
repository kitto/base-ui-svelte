// Ported from mui/base-ui packages/react/src/combobox/positioner/ComboboxPositionerContext.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../utils/index.js';

describe('ComboboxPositionerContext', () => {
	const { render } = createRenderer();

	it('throws a descriptive error when a required consumer is outside the positioner', async () => {
		const Consumer = svelte`
			<script lang="ts">
				import { useComboboxPositionerContext } from '../../../src/base/react/combobox/positioner/ComboboxPositionerContext.js';
				useComboboxPositionerContext();
			</script>
		`;

		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Consumer)).rejects.toThrow(
				'Base UI: <Combobox.Popup> and <Combobox.Arrow> must be used within the <Combobox.Positioner> component',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
