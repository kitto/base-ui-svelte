// Ported from mui/base-ui packages/react/src/combobox/input/ComboboxInput.android.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, svelte } from '../../utils/index.js';
import { fireEvent, screen } from '../../utils/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../../../src/base/utils/platform/index.js')>();
	return {
		...actual,
		platform: {
			...actual.platform,
			os: {
				...actual.platform.os,
				android: true,
			},
		},
	};
});

describe('<Combobox.Input /> on Android', () => {
	const { render } = createRenderer();

	it('propagates changes during Android composition', async () => {
		const onInputValueChange = vi.fn();
		await render(
			svelte`
      	<script lang="ts"> let { onInputValueChange } = $props(); </script>
      	<Combobox.Root onInputValueChange={onInputValueChange}>
      		<Combobox.Input />
      	</Combobox.Root>
      `,
			{ props: { onInputValueChange } },
		);

		const input = screen.getByRole('combobox');
		fireEvent.compositionStart(input);
		fireEvent.input(input, { target: { value: 'a' } });

		expect(onInputValueChange).toHaveBeenCalledWith('a', expect.anything());
	});
});
