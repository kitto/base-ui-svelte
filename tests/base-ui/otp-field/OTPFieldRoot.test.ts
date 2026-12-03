// Ported from mui/base-ui packages/react/src/otp-field/root/OTPFieldRoot.test.tsx @ v1.9.0
// React's `onChange` on a text control is the DOM `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, vi, describe, it } from 'vitest';
import { OTPField } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	screen,
	fireEvent,
	act,
	svelte,
	pasteText,
} from '../../utils/index.js';
import TestOTPField from './fixtures/TestOTPField.svelte';
import { REASONS } from '../../../src/base/react/internals/reasons.js';

describe('<OTPField.Root />', () => {
	const { render } = createRenderer();
	const OTP_LENGTH = 6;

	describeConformance(OTPField.Root, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<Part length={1} {...partProps} bind:ref />
		`,
	}));

	function getValues() {
		return screen
			.getAllByRole<HTMLInputElement>('textbox')
			.map((input) => input.value)
			.join('');
	}

	describe('value handling', () => {
		it('splits the default value across inputs', async () => {
			await render(TestOTPField, { props: { defaultValue: '12a34b56' } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
			expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
		});

		it('clamps an overlong default value to the rendered slot count', async () => {
			await render(TestOTPField, { props: { defaultValue: '12a34b56c7', name: 'otp' } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
			const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

			expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
			expect(inputs[0]).toHaveAttribute('maxlength', '6');
			inputs.slice(1).forEach((input) => {
				expect(input).not.toHaveAttribute('maxlength');
			});
			expect(hiddenInput).toHaveValue('123456');
		});

		it('assigns slot indexes from render order when omitted', async () => {
			await render(
				svelte`
						<OTPField.Root defaultValue="123" length={3}>
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
						</OTPField.Root>
				`,
			);

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
			expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3']);
		});

		it('supports grouped layouts without affecting slot counting', async () => {
			await render(
				svelte`
						<OTPField.Root defaultValue="123456" length={6}>
							<div data-testid="first-group">
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
							</div>
							<OTPField.Separator>-</OTPField.Separator>
							<div data-testid="second-group">
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
							</div>
						</OTPField.Root>
				`,
			);

			const root = screen.getByRole('group');
			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(root).toContainElement(screen.getByTestId('first-group'));
			expect(root).toContainElement(screen.getByTestId('second-group'));
			expect(screen.getByText('-')).toBeVisible();
			expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
		});

		it('updates the rendered value in controlled mode', async () => {
			const { setProps } = await render(TestOTPField, { props: { value: '123456' } });

			expect(getValues()).toBe('123456');

			await setProps({ value: '654321' });

			expect(getValues()).toBe('654321');
		});

		describe('prop: validationType', () => {
			describe('built-in filtering', () => {
				it('supports alphabetic values when set to `alpha`', async () => {
					await render(TestOTPField, {
						props: { defaultValue: '1a2b3Cd4', validationType: 'alpha' },
					});

					const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
					expect(inputs.map((input) => input.value)).toEqual(['a', 'b', 'C', 'd', '', '']);
				});

				it('supports typing alphabetic values when set to `alpha`', async () => {
					await render(TestOTPField, { props: { validationType: 'alpha' } });

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
					fireEvent.input(firstInput, { target: { value: '1a2b3C' } });

					expect(getValues()).toBe('abC');
				});

				it('supports alphanumeric values when set to `alphanumeric`', async () => {
					await render(TestOTPField, { props: { validationType: 'alphanumeric' } });

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
					fireEvent.input(firstInput, { target: { value: 'A1-B2c3' } });

					expect(getValues()).toBe('A1B2c3');
				});

				it('applies single-character validation to each visible slot', async () => {
					await render(TestOTPField, { props: { validationType: 'alphanumeric' } });

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

					expect(firstInput).toHaveAttribute('pattern', '[a-zA-Z0-9]{1}');
				});
			});

			describe('hidden validation input', () => {
				// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils. Unskip when it lands.
				// oxlint-disable-next-line vitest/no-disabled-tests
				it.skip('renders the hidden validation input with an alphanumeric pattern during SSR', () => {
					renderToString(
						svelte`<TestOTPField name="otp" required validationType="alphanumeric" />`,
					);

					const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

					expect(hiddenInput).not.toBeNull();
					expect(hiddenInput).toHaveAttribute('pattern', '[a-zA-Z0-9]{6}');
				});

				it('omits the hidden validation pattern when set to `none`', async () => {
					await render(TestOTPField, { props: { name: 'otp', validationType: 'none' } });

					const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

					expect(hiddenInput).not.toBeNull();
					expect(hiddenInput).not.toHaveAttribute('pattern');
				});

				it('allows a custom inputMode when validation is set to `none`', async () => {
					await render(TestOTPField, {
						props: { name: 'otp', validationType: 'none', inputMode: 'numeric' },
					});

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
					const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

					expect(firstInput).toHaveAttribute('inputmode', 'numeric');
					expect(hiddenInput).toHaveAttribute('inputmode', 'numeric');
				});

				it('allows overriding the built-in inputMode when needed', async () => {
					await render(TestOTPField, {
						props: { name: 'otp', validationType: 'numeric', inputMode: 'text' },
					});

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
					const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

					expect(firstInput).toHaveAttribute('inputmode', 'text');
					expect(hiddenInput).toHaveAttribute('inputmode', 'text');
				});
			});
		});

		describe('prop: normalizeValue', () => {
			it('supports custom normalization when `validationType` is `none`', async () => {
				await render(TestOTPField, {
					props: {
						validationType: 'none',
						normalizeValue: (value) => value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase(),
					},
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: 'ab-12 cd' } });

				expect(getValues()).toBe('AB12CD');
			});

			it('composes with built-in validation and advances focus', async () => {
				const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

				try {
					await render(TestOTPField, {
						props: {
							validationType: 'alphanumeric',
							normalizeValue: (value) => value.toUpperCase(),
						},
					});

					const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
					fireEvent.input(inputs[0], { target: { value: 'a!' } });

					expect(getValues()).toBe('A');
					expect(inputs[1]).toHaveFocus();
					expect(warnSpy).not.toHaveBeenCalled();
				} finally {
					warnSpy.mockRestore();
				}
			});

			it('composes built-in validation and custom normalization for pasted values', async () => {
				await render(TestOTPField, {
					props: { validationType: 'alphanumeric', normalizeValue: (value) => value.toUpperCase() },
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, 'ab-12 cd!');

				expect(getValues()).toBe('AB12CD');
			});

			it('composes built-in validation and custom normalization from a non-first slot', async () => {
				await render(TestOTPField, {
					props: {
						defaultValue: '12',
						validationType: 'alphanumeric',
						normalizeValue: (value) => value.toUpperCase(),
					},
				});

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

				await act(async () => {
					inputs[2].focus();
				});

				fireEvent.input(inputs[2], { target: { value: 'a!' } });

				expect(getValues()).toBe('12A');
				expect(inputs[3]).toHaveFocus();
			});
		});

		describe('prop: onValueChange', () => {
			it('fires `input-change` when typing', async () => {
				const onValueChange = vi.fn();

				await render(TestOTPField, { props: { onValueChange } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '1' } });

				expect(onValueChange).toHaveBeenCalledTimes(1);
				expect(onValueChange.mock.calls[0]?.[0]).toBe('1');
				expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires `input-clear` when clearing a slot by input', async () => {
				const onValueChange = vi.fn();

				await render(TestOTPField, { props: { defaultValue: '1', onValueChange } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '' } });

				expect(onValueChange).toHaveBeenCalledTimes(1);
				expect(onValueChange.mock.calls[0]?.[0]).toBe('');
				expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputClear);
			});
		});

		describe('prop: onValueInvalid', () => {
			it('fires when typing is normalized before the OTP value updates', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, { props: { onValueInvalid } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '1a' } });

				expect(getValues()).toBe('1');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1a');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires when custom normalization removes characters', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, {
					props: {
						validationType: 'none',
						inputMode: 'numeric',
						normalizeValue: (value) => value.replace(/[^0-3]/g, ''),
						onValueInvalid,
					},
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '1209' } });

				expect(getValues()).toBe('120');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1209');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires when custom normalization removes characters after built-in validation', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, {
					props: {
						validationType: 'numeric',
						normalizeValue: (value) => value.replace(/[^0-3]/g, ''),
						onValueInvalid,
					},
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '1209' } });

				expect(getValues()).toBe('120');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1209');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires when built-in validation removes characters before custom normalization expands the value', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, {
					props: {
						validationType: 'numeric',
						normalizeValue: (value) => (value === '1' ? '12' : value),
						onValueInvalid,
					},
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '1a' } });

				expect(getValues()).toBe('12');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1a');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires when custom normalization removes all characters after built-in validation', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, {
					props: { validationType: 'numeric', normalizeValue: () => '', onValueInvalid },
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '1' } });

				expect(getValues()).toBe('');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires `input-paste` when pasted text is normalized before the OTP value updates', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, { props: { onValueInvalid } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, '12a34');

				expect(getValues()).toBe('1234');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('12a34');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
			});

			it('fires `input-paste` when custom normalization removes characters after built-in validation', async () => {
				const onValueInvalid = vi.fn();

				await render(TestOTPField, {
					props: {
						validationType: 'numeric',
						normalizeValue: (value) => value.replace(/[^0-3]/g, ''),
						onValueInvalid,
					},
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, '1209');

				expect(getValues()).toBe('120');
				expect(onValueInvalid).toHaveBeenCalledTimes(1);
				expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1209');
				expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
			});
		});

		describe('prop: onValueComplete', () => {
			it('fires when typing completes the OTP', async () => {
				const onValueComplete = vi.fn();

				await render(TestOTPField, { props: { onValueComplete } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(onValueComplete).toHaveBeenCalledTimes(1);
				expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
				expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			});

			it('fires `input-paste` when pasting completes the OTP', async () => {
				const onValueComplete = vi.fn();

				await render(TestOTPField, { props: { onValueComplete } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, '123456');

				expect(onValueComplete).toHaveBeenCalledTimes(1);
				expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
				expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
			});

			it('fires `input-paste` when a complete paste replaces a complete OTP', async () => {
				const onValueComplete = vi.fn();

				await render(TestOTPField, { props: { onValueComplete } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, '123456');
				pasteText(firstInput, '654321');
				pasteText(firstInput, '654321');

				expect(onValueComplete).toHaveBeenCalledTimes(3);
				expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
				expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
				expect(onValueComplete.mock.calls[1]?.[0]).toBe('654321');
				expect(onValueComplete.mock.calls[1]?.[1].reason).toBe(REASONS.inputPaste);
				expect(onValueComplete.mock.calls[2]?.[0]).toBe('654321');
				expect(onValueComplete.mock.calls[2]?.[1].reason).toBe(REASONS.inputPaste);
			});

			it('fires `input-paste` when pasting into a middle slot completes the OTP', async () => {
				const onValueComplete = vi.fn();

				await render(TestOTPField, { props: { defaultValue: '12', onValueComplete } });

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

				await act(async () => {
					inputs[2].focus();
				});

				pasteText(inputs[2], '3456');

				expect(onValueComplete).toHaveBeenCalledTimes(1);
				expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
				expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
			});

			it('does not fire when a completion-making paste is canceled', async () => {
				const onValueComplete = vi.fn();

				await render(TestOTPField, {
					props: {
						onValueChange: (_, eventDetails) => {
							eventDetails.cancel();
						},
						onValueComplete,
					},
				});

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, '123456');

				expect(onValueComplete).not.toHaveBeenCalled();
			});

			it('does not fire before the OTP becomes complete', async () => {
				const onValueComplete = vi.fn();

				await render(TestOTPField, { props: { onValueComplete } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				fireEvent.input(firstInput, { target: { value: '12345' } });

				expect(onValueComplete).not.toHaveBeenCalled();
			});

			// DIVERGENCE: `value` is bindable, so the change is written back to the unbound prop and the field takes it. Base UI keeps the prop until the parent updates it.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('does not fire later for a stale controlled completion attempt', async () => {
				vi.useFakeTimers();

				try {
					const onValueComplete = vi.fn();

					await render(
						svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { onValueComplete } = $props(); let value = $state('');</script>
							<TestOTPField {value} onValueChange={() => {}} {onValueComplete} />
							<button type="button" onclick={() => (value = '654321')}>Apply value</button>
						`,
						{ props: { onValueComplete } },
					);

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
					fireEvent.input(firstInput, { target: { value: '123456' } });

					await act(async () => {
						vi.runAllTimers();
					});

					fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));

					expect(onValueComplete).not.toHaveBeenCalled();
				} finally {
					vi.useRealTimers();
				}
			});

			it('fires after an asynchronously accepted controlled completion', async () => {
				vi.useFakeTimers();

				try {
					const onValueComplete = vi.fn();

					await render(
						svelte`
							<script lang="ts">
								import TestOTPField from './fixtures/TestOTPField.svelte';
								let { onValueComplete } = $props();
								let value = $state('');
							</script>
							<TestOTPField
								{value}
								onValueChange={(nextValue: string) => {
									setTimeout(() => {
										value = nextValue;
									}, 10);
								}}
								{onValueComplete}
							/>
						`,
						{ props: { onValueComplete } },
					);

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
					fireEvent.input(firstInput, { target: { value: '123456' } });

					await act(async () => {
						vi.runAllTimers();
					});

					expect(onValueComplete).toHaveBeenCalledTimes(1);
					expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
					expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
				} finally {
					vi.useRealTimers();
				}
			});

			it('does not fire again when a controlled value changes from one complete value to another', async () => {
				const onValueComplete = vi.fn();

				await render(
					svelte`
						<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { onValueComplete } = $props(); let value = $state('123456');</script>
						<TestOTPField {value} onValueChange={() => {}} {onValueComplete} />
						<button type="button" onclick={() => (value = '654321')}>Apply value</button>
					`,
					{ props: { onValueComplete } },
				);

				fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));

				expect(onValueComplete).not.toHaveBeenCalled();
			});
		});
	});

	describe('Field', () => {
		it('associates Field.Label with the first slot', async () => {
			await render(
				svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
						<Field.Root>
							<Field.Label>Verification code</Field.Label>
							<TestOTPField />
						</Field.Root>
				`,
			);

			const label = screen.getByText('Verification code');
			const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(label).toHaveAttribute('for', firstInput.id);
		});

		it('applies the Field description to the group', async () => {
			await render(
				svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
						<Field.Root>
							<Field.Label data-testid="label">Verification code</Field.Label>
							<Field.Description data-testid="description">Enter the code.</Field.Description>
							<TestOTPField aria-describedby="external-description" />
						</Field.Root>
				`,
			);

			const label = screen.getByTestId('label');
			const description = screen.getByTestId('description');
			const group = screen.getByRole('group', { name: 'Verification code' });

			expect(group).toHaveAttribute('aria-labelledby', label.id);
			expect(group).toHaveAttribute('aria-describedby', `external-description ${description.id}`);
		});

		it('validates the latest value only after focus leaves the OTP field in onBlur mode', async () => {
			const validate = vi.fn(() => null);

			await render(
				svelte`
						<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { validate } = $props();</script>
							<Form>
								<Field.Root name="otp" validationMode="onBlur" {validate}>
									<TestOTPField validationType="none" />
								</Field.Root>
							</Form>
							<button type="button">Outside</button>
				`,
				{ props: { validate } },
			);

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			await act(async () => {
				inputs[0].focus();
			});
			fireEvent.input(inputs[0], { target: { value: '1' } });

			fireEvent.blur(inputs[1], { relatedTarget: inputs[2] });
			expect(validate).not.toHaveBeenCalled();

			fireEvent.blur(inputs[1], {
				relatedTarget: screen.getByRole('button', { name: 'Outside' }),
			});

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.calls[0]).toEqual(['1', { otp: '1' }]);
		});
	});

	describe('accessibility', () => {
		it('forwards root `aria-describedby` to the group', async () => {
			await render(TestOTPField, { props: { 'aria-describedby': 'description-id' } });

			expect(screen.getByRole('group')).toHaveAttribute('aria-describedby', 'description-id');
		});

		it('forwards root `aria-labelledby` to the group only', async () => {
			await render(
				svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
							<span id="label-id">Verification code</span>
							<TestOTPField aria-labelledby="label-id" />
				`,
			);

			const group = screen.getByRole('group', { name: 'Verification code' });
			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(group).toHaveAttribute('aria-labelledby', 'label-id');
			inputs.forEach((input) => {
				expect(input).not.toHaveAttribute('aria-labelledby', 'label-id');
			});
		});

		describe('prop: autoComplete', () => {
			it('applies the default autocomplete to the first slot only', async () => {
				await render(TestOTPField);

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

				expect(inputs[0]).toHaveAttribute('autocomplete', 'one-time-code');
				expect(inputs[1]).toHaveAttribute('autocomplete', 'off');
			});

			it('allows overriding the autocomplete attribute', async () => {
				await render(TestOTPField, { props: { autoComplete: 'off', name: 'otp' } });

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
				const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

				expect(inputs[0]).toHaveAttribute('autocomplete', 'off');
				expect(hiddenInput).toHaveAttribute('autocomplete', 'off');
			});
		});
	});

	describe('prop: disabled', () => {
		it('disables every slot and prevents value changes', async () => {
			const onValueChange = vi.fn();

			await render(TestOTPField, { props: { disabled: true, onValueChange } });

			const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(firstInput).toBeDisabled();
			expect(screen.getByRole('group')).toHaveAttribute('data-disabled', '');

			fireEvent.input(firstInput, { target: { value: '1' } });

			expect(getValues()).toBe('');
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe('prop: readOnly', () => {
		it('marks every slot as readonly and prevents value changes', async () => {
			const onValueChange = vi.fn();

			await render(TestOTPField, { props: { readOnly: true, onValueChange } });

			const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(firstInput).toHaveAttribute('readonly');
			expect(screen.getByRole('group')).toHaveAttribute('data-readonly', '');

			fireEvent.input(firstInput, { target: { value: '1' } });

			expect(getValues()).toBe('');
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it('tracks focus state when a readonly slot receives focus', async () => {
			await render(TestOTPField, { props: { readOnly: true } });

			const root = screen.getByRole('group');
			const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

			await act(async () => {
				firstInput.focus();
			});

			expect(root).toHaveAttribute('data-focused', '');
		});
	});

	describe('prop: mask', () => {
		describe('native masking', () => {
			it('renders password slot inputs when enabled', async () => {
				await render(TestOTPField, { props: { defaultValue: '123', mask: true } });

				expect(document.querySelectorAll('input[type="password"]')).toHaveLength(6);
			});
		});

		describe('slot overrides', () => {
			it('allows overriding the input type on individual slots', async () => {
				await render(
					svelte`
							<OTPField.Root length={1} mask>
								<OTPField.Input type="tel" />
							</OTPField.Root>
					`,
				);

				expect(screen.getByRole('textbox')).toHaveAttribute('type', 'tel');
			});
		});
	});

	describe('interactions', () => {
		describe('typing', () => {
			it('fills consecutive slots when typing multiple characters into the first input', async () => {
				await render(TestOTPField);

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(getValues()).toBe('123456');
			});

			it('replaces consecutive slots when typing multiple characters into a later input', async () => {
				await render(TestOTPField, { props: { defaultValue: '123456' } });

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(inputs[2], { target: { value: '99' } });

				expect(getValues()).toBe('129956');
			});
		});

		describe('pasting', () => {
			it('fills consecutive slots when pasting a code', async () => {
				const onValueChange = vi.fn();

				await render(TestOTPField, { props: { onValueChange } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				pasteText(firstInput, '123456');

				expect(getValues()).toBe('123456');
				expect(onValueChange).toHaveBeenCalledTimes(1);
				expect(onValueChange.mock.calls[0]?.[0]).toBe('123456');
				expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputPaste);
			});
		});

		describe('keyboard', () => {
			it('removes a character and moves focus to the previous slot with backspace', async () => {
				const onValueChange = vi.fn();

				await render(TestOTPField, { props: { defaultValue: '1234', onValueChange } });

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

				await act(async () => {
					inputs[1].focus();
				});

				fireEvent.keyDown(inputs[1], { key: 'Backspace' });

				expect(getValues()).toBe('134');
				expect(document.activeElement).toBe(inputs[0]);
				expect(onValueChange).toHaveBeenCalledTimes(1);
				expect(onValueChange.mock.calls[0]?.[0]).toBe('134');
				expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.keyboard);
			});

			it('does not fire `onValueChange` for Delete on an empty slot', async () => {
				const onValueChange = vi.fn();

				await render(TestOTPField, { props: { defaultValue: '1', onValueChange } });

				const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

				await act(async () => {
					inputs[1].focus();
				});

				fireEvent.keyDown(inputs[1], { key: 'Delete' });

				expect(getValues()).toBe('1');
				expect(onValueChange).not.toHaveBeenCalled();
			});

			it('does not fire `onValueChange` for Backspace on an already-empty first slot', async () => {
				const onValueChange = vi.fn();

				await render(TestOTPField, { props: { onValueChange } });

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				await act(async () => {
					firstInput.focus();
				});

				fireEvent.keyDown(firstInput, { key: 'Backspace' });

				expect(getValues()).toBe('');
				expect(document.activeElement).toBe(firstInput);
				expect(onValueChange).not.toHaveBeenCalled();
			});

			// DIVERGENCE: `value` is bindable, so the change is written back to the unbound prop and the field takes it. Base UI keeps the prop until the parent updates it.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('does not move focus later for a stale controlled change', async () => {
				vi.useFakeTimers();

				try {
					await render(svelte`
						<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let value = $state('');</script>
						<TestOTPField {value} onValueChange={() => {}} />
						<button type="button" onclick={() => (value = '9')}>Apply value</button>
					`);

					const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

					await act(async () => {
						inputs[0].focus();
					});

					fireEvent.input(inputs[0], { target: { value: '1' } });

					await act(async () => {
						vi.runAllTimers();
					});

					fireEvent.click(screen.getByRole('button', { name: 'Apply value' }));

					expect(document.activeElement).toBe(inputs[0]);
				} finally {
					vi.useRealTimers();
				}
			});

			it('moves focus after an asynchronously accepted controlled change', async () => {
				vi.useFakeTimers();

				try {
					await render(svelte`
						<script lang="ts">
							import TestOTPField from './fixtures/TestOTPField.svelte';
							let value = $state('');
						</script>
						<TestOTPField
							{value}
							onValueChange={(nextValue: string) => {
								setTimeout(() => {
									value = nextValue;
								}, 10);
							}}
						/>
					`);

					const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

					await act(async () => {
						inputs[0].focus();
					});

					fireEvent.input(inputs[0], { target: { value: '1' } });

					await act(async () => {
						vi.runAllTimers();
					});

					expect(document.activeElement).toBe(inputs[1]);
				} finally {
					vi.useRealTimers();
				}
			});
		});
	});

	describe('Form', () => {
		it('blocks form submission while the code is incomplete', async () => {
			await render(
				svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
						<form data-testid="form">
							<TestOTPField defaultValue="123" name="otp" required />
							<button type="submit">Submit</button>
						</form>
				`,
			);

			expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(false);
		});

		it('allows form submission when the code is complete', async () => {
			await render(
				svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
						<form data-testid="form">
							<TestOTPField defaultValue="123456" name="otp" required />
							<button type="submit">Submit</button>
						</form>
				`,
			);

			expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(true);
		});

		it('renders the hidden validation input with the provided name', async () => {
			await render(TestOTPField, { props: { name: 'otp' } });

			expect(document.querySelector('input[name="otp"]')).not.toBeNull();
		});

		it('redirects hidden validation input focus to the first visible slot', async () => {
			await render(TestOTPField, { props: { name: 'otp' } });

			const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
			const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

			expect(hiddenInput).not.toBeNull();

			await act(async () => {
				hiddenInput!.focus();
			});

			expect(firstInput).toHaveFocus();
		});

		it('accepts valid hidden-input autofill and preserves focus when autofill is cleared', async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();

			await render(TestOTPField, { props: { name: 'otp', onValueChange, onValueInvalid } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
			const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

			expect(hiddenInput).not.toBeNull();

			fireEvent.input(hiddenInput!, { target: { value: '123456' } });

			expect(getValues()).toBe('123456');
			expect(inputs[5]).toHaveFocus();
			expect(onValueInvalid).not.toHaveBeenCalled();

			fireEvent.input(hiddenInput!, { target: { value: '' } });

			expect(getValues()).toBe('');
			expect(inputs[5]).toHaveFocus();
			expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(['123456', '']);
			expect(onValueInvalid).not.toHaveBeenCalled();
		});

		it('handles password manager autofill through the hidden input', async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();
			const onValueComplete = vi.fn();

			await render(TestOTPField, {
				props: { name: 'otp', onValueChange, onValueInvalid, onValueComplete },
			});

			const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

			expect(hiddenInput).not.toBeNull();

			fireEvent.input(hiddenInput!, { target: { value: '12a34b56' } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '5', '6']);
			expect(document.activeElement).toBe(inputs[5]);
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe('123456');
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe('12a34b56');
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueComplete.mock.calls.length).toBe(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe('123456');
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it('composes validation and custom normalization during hidden input autofill', async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();
			const onValueComplete = vi.fn();

			await render(TestOTPField, {
				props: {
					name: 'otp',
					validationType: 'alphanumeric',
					normalizeValue: (value) => value.toUpperCase(),
					onValueChange,
					onValueInvalid,
					onValueComplete,
				},
			});

			const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

			expect(hiddenInput).not.toBeNull();

			fireEvent.input(hiddenInput!, { target: { value: 'ab-12 cd!' } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			expect(inputs.map((input) => input.value)).toEqual(['A', 'B', '1', '2', 'C', 'D']);
			expect(document.activeElement).toBe(inputs[5]);
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe('AB12CD');
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe('ab-12 cd!');
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueComplete.mock.calls.length).toBe(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe('AB12CD');
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it.each([
			{ lockState: 'readOnly', ariaInvalid: 'true' },
			{ lockState: 'disabled', ariaInvalid: null },
		] as const)(
			'ignores hidden-input autofill when $lockState inside Field',
			async ({ lockState, ariaInvalid }) => {
				const onValueChange = vi.fn();
				const onValueInvalid = vi.fn();
				const onValueComplete = vi.fn();

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { lockState, onValueChange, onValueInvalid, onValueComplete } = $props();</script>
							<Form errors={{ otp: 'test' }}>
								<Field.Root name="otp">
									<TestOTPField readOnly={lockState === 'readOnly'} disabled={lockState === 'disabled'} {onValueChange} {onValueInvalid} {onValueComplete} />
									<Field.Error data-testid="error" />
								</Field.Root>
							</Form>
					`,
					{ props: { lockState, onValueChange, onValueInvalid, onValueComplete } },
				);

				const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

				expect(hiddenInput).not.toBeNull();
				expect(screen.getByTestId('error')).toHaveTextContent('test');
				const inputs = screen.getAllByRole('textbox');
				expect(inputs.map((input) => input.getAttribute('aria-invalid'))).toEqual(
					inputs.map(() => ariaInvalid),
				);

				fireEvent.input(hiddenInput!, { target: { value: '12a34b56' } });

				expect(getValues()).toBe('');
				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueInvalid).not.toHaveBeenCalled();
				expect(onValueComplete).not.toHaveBeenCalled();
				expect(screen.getByTestId('error')).toHaveTextContent('test');
			},
		);

		it.each([{ lockState: 'readOnly' }, { lockState: 'disabled' }] as const)(
			'ignores hidden-input autofill when $lockState outside Field',
			async ({ lockState }) => {
				const onValueChange = vi.fn();
				const onValueInvalid = vi.fn();
				const onValueComplete = vi.fn();

				await render(TestOTPField, {
					props: {
						readOnly: lockState === 'readOnly',
						disabled: lockState === 'disabled',
						name: 'otp',
						onValueChange,
						onValueInvalid,
						onValueComplete,
					},
				});

				const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

				expect(hiddenInput).not.toBeNull();
				// Without a Field wrapper, nothing marks the inputs invalid.
				const inputs = screen.getAllByRole('textbox');
				expect(inputs.map((input) => input.getAttribute('aria-invalid'))).toEqual(
					inputs.map(() => null),
				);

				fireEvent.input(hiddenInput!, { target: { value: '12a34b56' } });

				expect(getValues()).toBe('');
				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueInvalid).not.toHaveBeenCalled();
				expect(onValueComplete).not.toHaveBeenCalled();
			},
		);

		describe('prop: autoSubmit', () => {
			const flushSyncLifecycleError = 'flushSync was called from inside a lifecycle method';

			function spyOnFlushSyncLifecycleError() {
				return vi.spyOn(console, 'error').mockImplementation((...args) => {
					if (args.some((arg) => String(arg).includes(flushSyncLifecycleError))) {
						return;
					}

					throw new Error(`Unexpected console.error: ${args.map(String).join(' ')}`);
				});
			}

			it('does not auto-submit the owning form when the OTP becomes complete by default', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
				});

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
							<form onsubmit={handleSubmit}>
								<TestOTPField />
								<button type="submit">Submit</button>
							</form>
					`,
					{ props: { handleSubmit } },
				);

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(getValues()).toBe('123456');
				expect(handleSubmit).not.toHaveBeenCalled();
			});

			it('submits the completed named OTP value from the owning form when enabled', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();

					expect(new FormData(event.currentTarget).get('otp')).toBe('123456');
				});

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
							<form onsubmit={handleSubmit}>
								<TestOTPField name="otp" required autoSubmit />
								<button type="submit">Submit</button>
							</form>
					`,
					{ props: { handleSubmit } },
				);

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(getValues()).toBe('123456');
				expect(handleSubmit).toHaveBeenCalledTimes(1);
			});

			it('keeps the completed value when the owning form has no requestSubmit method', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
				});
				const onValueComplete = vi.fn();

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit, onValueComplete } = $props();</script>
							<form aria-label="verification" onsubmit={handleSubmit}>
								<TestOTPField name="otp" autoSubmit {onValueComplete} />
							</form>
					`,
					{ props: { handleSubmit, onValueComplete } },
				);

				const form = screen.getByRole<HTMLFormElement>('form', { name: 'verification' });
				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');
				Object.defineProperty(form, 'requestSubmit', { configurable: true, value: undefined });

				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(getValues()).toBe('123456');
				expect(onValueComplete).toHaveBeenCalledTimes(1);
				expect(handleSubmit).not.toHaveBeenCalled();
			});

			it('does not call flushSync inside a layout effect when auto-submitting a Base UI Form', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
				});
				const consoleErrorSpy = spyOnFlushSyncLifecycleError();

				try {
					await render(
						svelte`
								<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
								<Form onsubmit={handleSubmit}>
									<Field.Root name="otp">
										<TestOTPField autoSubmit />
									</Field.Root>
								</Form>
						`,
						{ props: { handleSubmit } },
					);

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

					fireEvent.input(firstInput, { target: { value: '123456' } });

					expect(getValues()).toBe('123456');
					expect(handleSubmit).toHaveBeenCalledTimes(1);
					expect(consoleErrorSpy).not.toHaveBeenCalled();
				} finally {
					consoleErrorSpy.mockRestore();
				}
			});

			it('blocks invalid Base UI Form auto-submit without calling flushSync inside a layout effect', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
				});
				const consoleErrorSpy = spyOnFlushSyncLifecycleError();

				try {
					await render(
						svelte`
								<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
								<Form onsubmit={handleSubmit}>
									<Field.Root name="otp" validate={() => 'Invalid OTP'}>
										<TestOTPField autoSubmit />
										<Field.Error data-testid="error" />
									</Field.Root>
								</Form>
						`,
						{ props: { handleSubmit } },
					);

					const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

					fireEvent.input(firstInput, { target: { value: '123456' } });

					expect(getValues()).toBe('123456');
					expect(handleSubmit).not.toHaveBeenCalled();
					expect(screen.getByTestId('error')).toHaveTextContent('Invalid OTP');
					expect(consoleErrorSpy).not.toHaveBeenCalled();
				} finally {
					consoleErrorSpy.mockRestore();
				}
			});

			it('keeps focus on the first invalid field when auto-submit is blocked', async () => {
				await render(
					svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
							<Form>
								<Field.Root name="email" validate={() => 'Required'}>
									<Field.Label>Email</Field.Label>
									<Field.Control />
									<Field.Error />
								</Field.Root>
								<Field.Root name="otp">
									<TestOTPField autoSubmit />
								</Field.Root>
							</Form>
					`,
				);

				const emailInput = screen.getByRole('textbox', { name: 'Email' });
				const otpInputs = screen
					.getAllByRole<HTMLInputElement>('textbox')
					.filter((input) => input !== emailInput);

				fireEvent.input(otpInputs[0], { target: { value: '123456' } });

				expect(emailInput).toHaveAttribute('aria-invalid', 'true');
				expect(emailInput).toHaveFocus();
			});

			it('does not submit the owning form before the OTP becomes complete when enabled', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
				});

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
							<form onsubmit={handleSubmit}>
								<TestOTPField autoSubmit />
								<button type="submit">Submit</button>
							</form>
					`,
					{ props: { handleSubmit } },
				);

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(firstInput, { target: { value: '12345' } });

				expect(getValues()).toBe('12345');
				expect(handleSubmit).not.toHaveBeenCalled();
			});
		});

		describe('prop: form', () => {
			it('submits an associated external form when used with `autoSubmit`', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();

					expect(new FormData(event.currentTarget).get('otp')).toBe('123456');
				});

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
								<form id="verification-form" onsubmit={handleSubmit}>
									<button type="submit">Submit</button>
								</form>
								<TestOTPField form="verification-form" name="otp" autoSubmit />
					`,
					{ props: { handleSubmit } },
				);

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(getValues()).toBe('123456');
				expect(handleSubmit).toHaveBeenCalledTimes(1);
			});

			it('does not submit an ancestor form when the explicit form id is not a form', async () => {
				const handleSubmit = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
				});

				await render(
					svelte`
							<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { handleSubmit } = $props();</script>
								<div id="verification-form"></div>
								<form onsubmit={handleSubmit}>
									<TestOTPField form="verification-form" name="otp" autoSubmit />
								</form>
					`,
					{ props: { handleSubmit } },
				);

				const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

				fireEvent.input(firstInput, { target: { value: '123456' } });

				expect(getValues()).toBe('123456');
				expect(handleSubmit).not.toHaveBeenCalled();
			});
		});

		describe('server-side rendering', () => {
			// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils. Unskip when it lands.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('renders visible inputs with unique IDs', () => {
				renderToString(svelte`<TestOTPField data-testid="root" id="verification-code" />`);

				const inputs = screen.getByTestId('root').querySelectorAll('input');

				expect(Array.from(inputs, (input) => input.id)).toEqual([
					'verification-code',
					'verification-code-2',
					'verification-code-3',
					'verification-code-4',
					'verification-code-5',
					'verification-code-6',
				]);
			});

			// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils. Unskip when it lands.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('renders a hidden validation input with the provided length', () => {
				renderToString(svelte`<TestOTPField name="otp" required />`);

				const hiddenInput = document.querySelector<HTMLInputElement>('input[name="otp"]');

				expect(hiddenInput).not.toBeNull();
				expect(hiddenInput).toHaveAttribute('minlength', '6');
				expect(hiddenInput).toHaveAttribute('maxlength', '6');
				expect(hiddenInput).toHaveAttribute('pattern', '\\d{6}');
			});
		});
	});

	describe('[data-focused] without a blur event', () => {
		it('is removed when the focused field becomes disabled', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">
						import TestOTPField from './fixtures/TestOTPField.svelte';
						let { firstMounted = true, firstDisabled = false } = $props();
					</script>
					<Field.Root data-testid="field">
						{#if firstMounted}
							<TestOTPField data-testid="first" disabled={firstDisabled} />
						{/if}
					</Field.Root>
				`,
				{ props: { firstMounted: true, firstDisabled: false } },
			);

			await act(async () => {
				screen.getAllByRole<HTMLInputElement>('textbox')[0].focus();
			});

			expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			expect(screen.getByTestId('first')).toHaveAttribute('data-focused', '');

			await setProps({ firstDisabled: true });

			expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('first')).not.toHaveAttribute('data-focused');
		});

		it('is removed when the focused field unmounts', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">
						import TestOTPField from './fixtures/TestOTPField.svelte';
						let { firstMounted = true, firstDisabled = false } = $props();
					</script>
					<Field.Root data-testid="field">
						{#if firstMounted}
							<TestOTPField data-testid="first" disabled={firstDisabled} />
						{/if}
					</Field.Root>
				`,
				{ props: { firstMounted: true, firstDisabled: false } },
			);

			await act(async () => {
				screen.getAllByRole<HTMLInputElement>('textbox')[0].focus();
			});

			expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

			await setProps({ firstMounted: false });

			expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
		});

		it('is kept when a previously focused slot unmounts after focus moves to a sibling', async () => {
			// `inputCount` trails `length` by a render, so shrinking both at once warns about a
			// mismatch that never reaches the DOM. Silencing it keeps the test from passing only on
			// CI's retry, where `warn`'s dedupe swallows the message it failed on the first time.
			const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			try {
				const { setProps } = await render(
					svelte`
						<script lang="ts">let { firstMounted = true } = $props();</script>
						<Field.Root data-testid="field">
							<OTPField.Root length={firstMounted ? 3 : 2} defaultValue="1" data-testid="otp">
								{#if firstMounted}
									<OTPField.Input />
								{/if}
								<OTPField.Input />
								<OTPField.Input />
							</OTPField.Root>
						</Field.Root>
					`,
					{ props: { firstMounted: true } },
				);
				const [first, second] = screen.getAllByRole<HTMLInputElement>('textbox');

				await act(async () => {
					first.focus();
				});
				await act(async () => {
					second.focus();
				});

				expect(second).toHaveFocus();
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
				expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');

				await setProps({ firstMounted: false });

				expect(second).toHaveFocus();
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
				expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');
			} finally {
				warnSpy.mockRestore();
			}
		});

		it('is removed when the focused slot unmounts but its field remains', async () => {
			// Unmounting one slot leaves `length` out of sync with the rendered inputs, which is
			// irrelevant to what this test asserts. `warn` dedupes on the message, so `length={3}`
			// keeps this silenced warning from consuming the messages other tests assert.
			const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			try {
				const { setProps } = await render(
					svelte`
						<script lang="ts">let { firstMounted = true } = $props();</script>
						<Field.Root data-testid="field">
							<OTPField.Root length={3} data-testid="otp">
								{#if firstMounted}
									<OTPField.Input />
								{/if}
								<OTPField.Input />
								<OTPField.Input />
							</OTPField.Root>
						</Field.Root>
					`,
					{ props: { firstMounted: true } },
				);

				await act(async () => {
					screen.getAllByRole<HTMLInputElement>('textbox')[0].focus();
				});
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
				expect(screen.getByTestId('otp')).toHaveAttribute('data-focused', '');

				await setProps({ firstMounted: false });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
				expect(screen.getByTestId('otp')).not.toHaveAttribute('data-focused');
			} finally {
				warnSpy.mockRestore();
			}
		});
	});

	it('updates standalone filled and focused state on the root', async () => {
		await render(TestOTPField, { props: { 'data-testid': 'root' } });

		const root = screen.getByTestId('root');
		const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

		expect(root).not.toHaveAttribute('data-filled');
		expect(root).not.toHaveAttribute('data-focused');

		await act(async () => {
			firstInput.focus();
		});

		expect(root).toHaveAttribute('data-focused', '');

		fireEvent.input(firstInput, { target: { value: '1' } });

		expect(root).toHaveAttribute('data-filled', '');

		fireEvent.blur(firstInput);

		expect(root).not.toHaveAttribute('data-focused');
	});

	it('sets `data-complete` when all slots are filled', async () => {
		await render(TestOTPField, { props: { 'data-testid': 'root', defaultValue: '123456' } });

		expect(screen.getByTestId('root')).toHaveAttribute('data-complete', '');
	});

	it('renders a fallback hidden input id when name is not provided', async () => {
		await render(TestOTPField, { props: { id: 'verification-code' } });

		expect(document.querySelector('#verification-code-hidden-input')).not.toBeNull();
	});

	it('warns when length does not match the rendered input count', async () => {
		const warnSpy = vi
			.spyOn(console, 'warn')
			.mockName('console.warn')
			.mockImplementation(() => {});

		await render(
			svelte`
					<script lang="ts">let { OTP_LENGTH } = $props();</script>
					<OTPField.Root length={OTP_LENGTH}>
						<OTPField.Input />
						<OTPField.Input />
						<OTPField.Input />
						<OTPField.Input />
						<OTPField.Input />
					</OTPField.Root>
			`,
			{ props: { OTP_LENGTH } },
		);

		expect(warnSpy.mock.calls.length).toBe(1);
		expect(warnSpy.mock.calls[0]?.[0]).toContain(
			'Base UI: <OTPField.Root> `length` must match the number of rendered <OTPField.Input /> parts.',
		);
		expect(warnSpy.mock.calls[0]?.[0]).toContain('Received `length={6}` but rendered 5 inputs.');

		warnSpy.mockRestore();
	});

	it('warns with singular input wording when one input is rendered', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(
				svelte`
						<OTPField.Root length={2}>
							<OTPField.Input />
						</OTPField.Root>
				`,
			);

			expect(warnSpy).toHaveBeenCalledTimes(1);
			expect(warnSpy.mock.calls[0]?.[0]).toContain('Received `length={2}` but rendered 1 input.');
		} finally {
			warnSpy.mockRestore();
		}
	});

	it.each([0, -1, 3.7, Number.NaN, Number.POSITIVE_INFINITY])(
		'warns when length is not a positive integer (%p)',
		async (invalidLength) => {
			const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			try {
				await render(
					svelte`
						<script lang="ts">let { invalidLength } = $props();</script>
						<OTPField.Root length={invalidLength} />
				`,
					{ props: { invalidLength } },
				);

				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy.mock.calls[0]?.[0]).toContain(
					`Base UI: <OTPField.Root> \`length\` must be a positive integer. Received \`length={${String(invalidLength)}}\`.`,
				);
			} finally {
				warnSpy.mockRestore();
			}
		},
	);
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped tests above
// call it.
function renderToString(
	_component: unknown,
	_options?: unknown,
): { hydrate: () => void; container: HTMLElement } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
