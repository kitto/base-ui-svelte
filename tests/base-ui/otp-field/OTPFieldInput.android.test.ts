// Ported from mui/base-ui packages/react/src/otp-field/input/OTPFieldInput.android.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { describe, expect, it, vi } from 'vitest';
import { createRenderer, screen, fireEvent, act, svelte } from '../../utils/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async () => {
	const actual = await vi.importActual<typeof import('../../../src/base/utils/platform/index.js')>(
		'../../../src/base/utils/platform/index.js',
	);

	return {
		...actual,
		platform: {
			...actual.platform,
			os: { ...actual.platform.os, android: true },
		},
	};
});

describe('<OTPField.Input /> Android', () => {
	const { render } = createRenderer();

	it('commits each change during an IME composition', async () => {
		const onValueChange = vi.fn();

		await render(
			svelte`
					<script lang="ts">let { onValueChange } = $props();</script>
					<OTPField.Root length={3} validationType="alphanumeric" {onValueChange}>
						<OTPField.Input />
						<OTPField.Input />
						<OTPField.Input />
					</OTPField.Root>
			`,
			{ props: { onValueChange } },
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[0].focus();
		});

		fireEvent.compositionStart(inputs[0]);
		fireEvent.input(inputs[0], { target: { value: 'a' } });

		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenLastCalledWith('a', expect.anything());
		expect(document.activeElement).toBe(inputs[1]);

		fireEvent.compositionEnd(inputs[0]);

		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(inputs.map((input) => input.value)).toEqual(['a', '', '']);
	});
});
