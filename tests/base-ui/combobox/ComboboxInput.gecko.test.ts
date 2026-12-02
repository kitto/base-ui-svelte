// Ported from mui/base-ui packages/react/src/combobox/input/ComboboxInput.gecko.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { DirectionProvider } from '../../../src/index.js';
import { createRenderer, svelte } from '../../utils/index.js';
import { screen } from '../../utils/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../../../src/base/utils/platform/index.js')>();
	return {
		...actual,
		platform: {
			...actual.platform,
			engine: {
				...actual.platform.engine,
				gecko: true,
			},
		},
	};
});

describe('<Combobox.Input /> in Gecko RTL', () => {
	const { render } = createRenderer();

	it('uses Gecko RTL caret positions for Home and End', async () => {
		const { user } = await render(
			svelte`
      	<DirectionProvider direction="rtl">
      		<Combobox.Root defaultInputValue="apple">
      			<Combobox.Input />
      		</Combobox.Root>
      	</DirectionProvider>
      `,
		);

		const input = screen.getByRole<HTMLInputElement>('combobox');
		input.focus();

		await user.keyboard('{Home}');
		expect(input.selectionStart).toBe(input.value.length);

		await user.keyboard('{End}');
		expect(input.selectionStart).toBe(0);
	});
});
