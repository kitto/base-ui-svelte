// Ported from mui/base-ui packages/react/src/combobox/portal/ComboboxPortalContext.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, svelte } from '../../utils/index.js';

describe('ComboboxPortalContext', () => {
	const { render } = createRenderer();

	it('throws a descriptive error when used outside <Combobox.Portal>', async () => {
		const Consumer = svelte`
			<script lang="ts">
				import { useComboboxPortalContext } from '../../../src/base/react/combobox/portal/ComboboxPortalContext.js';
				useComboboxPortalContext();
			</script>
		`;

		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(Consumer)).rejects.toThrow('Base UI: <Combobox.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});
});
