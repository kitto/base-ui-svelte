// Ported from mui/base-ui packages/react/src/number-field/root/NumberFieldRoot.iOS.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, vi, describe, it } from 'vitest';
import { createRenderer, screen, svelte } from '../../utils/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async () => {
	const actual = await vi.importActual<typeof import('../../../src/base/utils/platform/index.js')>(
		'../../../src/base/utils/platform/index.js',
	);

	return {
		...actual,
		platform: {
			...actual.platform,
			os: { ...actual.platform.os, ios: true, apple: true },
		},
	};
});

describe('<NumberField.Root /> iOS', () => {
	const { render } = createRenderer();

	// The iOS numeric software keyboard has no decimal key, and no minus key at all, so the input
	// mode is widened just enough to keep every valid character typeable.
	it('uses the decimal keyboard when negative values are impossible', async () => {
		await render(
			svelte`
					<NumberField.Root min={0}>
						<NumberField.Input />
					</NumberField.Root>
			`,
		);

		expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'decimal');
	});

	it('uses the text keyboard when negative values are allowed', async () => {
		await render(
			svelte`
					<NumberField.Root min={-5}>
						<NumberField.Input />
					</NumberField.Root>
			`,
		);

		expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'text');
	});

	it('uses the text keyboard when no minimum is set', async () => {
		await render(
			svelte`
					<NumberField.Root>
						<NumberField.Input />
					</NumberField.Root>
			`,
		);

		expect(screen.getByRole('textbox')).toHaveAttribute('inputmode', 'text');
	});
});
