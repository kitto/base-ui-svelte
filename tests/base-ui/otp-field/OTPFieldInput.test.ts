// Ported from mui/base-ui packages/react/src/otp-field/input/OTPFieldInput.test.tsx @ v1.9.0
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

describe('<OTPField.Input />', () => {
	const { render } = createRenderer();
	const OTP_LENGTH = 6;
	const modifierKeys = [
		['Ctrl', { ctrlKey: true }],
		['Cmd', { metaKey: true }],
	] as const;

	describeConformance(OTPField.Input, () => ({
		refInstanceof: window.HTMLInputElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<OTPField.Root length={1}>
				<Part {...partProps} bind:ref />
			</OTPField.Root>
		`,
	}));

	function pasteWithError(target: HTMLElement, error: Error) {
		const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
		Object.defineProperty(pasteEvent, 'clipboardData', {
			value: {
				getData() {
					throw error;
				},
			},
		});

		fireEvent(target, pasteEvent);
	}

	it('renders one textbox per slot', async () => {
		await render(TestOTPField);

		expect(screen.getAllByRole('textbox')).toHaveLength(6);
	});

	it('moves focus with arrow keys', async () => {
		await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'ArrowRight' });
		expect(document.activeElement).toBe(inputs[2]);

		fireEvent.keyDown(inputs[2], { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('moves focus with arrow keys in RTL', async () => {
		await render(
			svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
					<DirectionProvider direction="rtl">
						<TestOTPField defaultValue="12" />
					</DirectionProvider>
			`,
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(inputs[2]);

		fireEvent.keyDown(inputs[2], { key: 'ArrowRight' });
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('redirects focus to the first empty slot when a later empty slot is focused', async () => {
		await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[4].focus();
		});

		expect(document.activeElement).toBe(inputs[2]);
	});

	it('moves focus to the next slot after typing', async () => {
		await render(TestOTPField);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[0].focus();
		});

		fireEvent.input(inputs[0], { target: { value: '1' } });

		expect(document.activeElement).toBe(inputs[1]);
	});

	it('selects the last slot after typing into it for the first time', async () => {
		await render(TestOTPField, { props: { defaultValue: '12345' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
		const lastInput = inputs[5];

		await act(async () => {
			lastInput.focus();
		});

		fireEvent.input(lastInput, { target: { value: '6' } });

		expect(document.activeElement).toBe(lastInput);
		expect(lastInput.selectionStart).toBe(0);
		expect(lastInput.selectionEnd).toBe(1);
	});

	it('keeps focus in place when typing is canceled', async () => {
		await render(TestOTPField, {
			props: {
				onValueChange: (_, eventDetails) => {
					eventDetails.cancel();
				},
			},
		});

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[0].focus();
		});

		fireEvent.input(inputs[0], { target: { value: '1' } });

		expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('keeps the filled slot selected when typing an invalid character', async () => {
		await render(TestOTPField, { props: { defaultValue: '1' } });

		const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			firstInput.focus();
		});

		fireEvent.input(firstInput, { target: { value: 'a' } });

		expect(firstInput).toHaveValue('1');
		expect(document.activeElement).toBe(firstInput);
		expect(firstInput.selectionStart).toBe(0);
		expect(firstInput.selectionEnd).toBe(1);
	});

	it('commits an IME composition once on compositionend instead of per intermediate change', async () => {
		const onValueChange = vi.fn();

		await render(TestOTPField, { props: { validationType: 'alphanumeric', onValueChange } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
		const firstInput = inputs[0];

		await act(async () => {
			firstInput.focus();
		});

		fireEvent.compositionStart(firstInput);

		// Safari can surface in-progress IME text through `change` as an accumulating string.
		fireEvent.input(firstInput, { target: { value: 'd' } });
		fireEvent.input(firstInput, { target: { value: 'dd' } });
		fireEvent.input(firstInput, { target: { value: 'ddd' } });

		// No value commits while the composition is active; the text is only buffered for display.
		expect(onValueChange).not.toHaveBeenCalled();
		expect(inputs.map((input) => input.value)).toEqual(['ddd', '', '', '', '', '']);

		fireEvent.compositionEnd(firstInput, { target: { value: 'ddd' } });

		// The final composed value commits once across three slots, not six.
		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenLastCalledWith('ddd', expect.anything());
		expect(inputs.map((input) => input.value)).toEqual(['d', 'd', 'd', '', '', '']);
		expect(document.activeElement).toBe(inputs[3]);
	});

	it('reports characters rejected from a committed IME composition', async () => {
		const onValueChange = vi.fn();
		const onValueInvalid = vi.fn();

		await render(TestOTPField, { props: { onValueChange, onValueInvalid } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
		const firstInput = inputs[0];

		await act(async () => {
			firstInput.focus();
		});

		fireEvent.compositionStart(firstInput);
		fireEvent.input(firstInput, { target: { value: '1a' } });

		expect(onValueInvalid).not.toHaveBeenCalled();

		fireEvent.compositionEnd(firstInput, { target: { value: '1a' } });

		expect(onValueInvalid).toHaveBeenCalledTimes(1);
		expect(onValueInvalid.mock.calls[0]?.[0]).toBe('1a');
		expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenLastCalledWith('1', expect.anything());
		expect(inputs.map((input) => input.value)).toEqual(['1', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('ignores keyboard commands while a composition is buffered', async () => {
		const onValueChange = vi.fn();

		await render(TestOTPField, {
			props: { validationType: 'alphanumeric', defaultValue: '12', onValueChange },
		});

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
		const thirdInput = inputs[2];

		await act(async () => {
			thirdInput.focus();
		});

		fireEvent.compositionStart(thirdInput);
		fireEvent.input(thirdInput, { target: { value: 'a' } });

		// iOS Safari fires a real `Backspace` keydown while the IME is still composing.
		fireEvent.keyDown(thirdInput, { key: 'Backspace' });

		expect(onValueChange).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(thirdInput);
		expect(inputs.map((input) => input.value)).toEqual(['1', '2', 'a', '', '', '']);

		// The IME deleted its own text, so the composition ends empty and nothing commits.
		fireEvent.compositionEnd(thirdInput, { target: { value: '' } });

		expect(onValueChange).not.toHaveBeenCalled();
		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '', '', '', '']);
	});

	it.each([{ prop: 'disabled' as const }, { prop: 'readOnly' as const }])(
		'does not commit a composition that ends after the field becomes $prop',
		async ({ prop }) => {
			const onValueChange = vi.fn();

			const { setProps } = await render(TestOTPField, {
				props: {
					validationType: 'alphanumeric',
					onValueChange,
					disabled: undefined,
					readOnly: undefined,
				},
			});

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
			const firstInput = inputs[0];

			await act(async () => {
				firstInput.focus();
			});

			fireEvent.compositionStart(firstInput);
			fireEvent.input(firstInput, { target: { value: 'abc' } });

			await setProps({ [prop]: true });

			fireEvent.compositionEnd(firstInput, { target: { value: 'abc' } });

			expect(onValueChange).not.toHaveBeenCalled();
			expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
		},
	);

	it('selects the slot value on mousedown', async () => {
		await render(TestOTPField, { props: { defaultValue: '1' } });

		const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

		fireEvent.mouseDown(firstInput);

		expect(firstInput.selectionStart).toBe(0);
		expect(firstInput.selectionEnd).toBe(1);
	});

	it('allows a composed mousedown handler to prevent focus', async () => {
		await render(
			svelte`
					<OTPField.Root length={2}>
						<OTPField.Input onmousedown={(event) => {
								event.preventDefault();
							}} />
						<OTPField.Input />
					</OTPField.Root>
			`,
		);

		const [firstInput] = screen.getAllByRole<HTMLInputElement>('textbox');

		expect(fireEvent.mouseDown(firstInput)).toBe(false);
		expect(firstInput).not.toHaveFocus();
	});

	// DIVERGENCE: `focus` is not cancelable in the DOM, so `preventDefault()` leaves `defaultPrevented` false. React's synthetic event records the call. Use `event.preventBaseUIHandler()`.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('allows a composed focus handler to prevent internal focus state', async () => {
		await render(
			svelte`
					<OTPField.Root data-testid="root" length={1}>
						<OTPField.Input onfocus={(event) => {
								event.preventDefault();
							}} />
					</OTPField.Root>
			`,
		);

		const root = screen.getByTestId('root');
		const input = screen.getByRole<HTMLInputElement>('textbox');

		await act(async () => {
			input.focus();
		});

		expect(input).toHaveFocus();
		expect(root).not.toHaveAttribute('data-focused');
	});

	// DIVERGENCE: `blur` is not cancelable in the DOM, so `preventDefault()` leaves `defaultPrevented` false. React's synthetic event records the call. Use `event.preventBaseUIHandler()`.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('allows a composed blur handler to preserve internal focus state', async () => {
		await render(
			svelte`
						<OTPField.Root data-testid="root" length={1}>
							<OTPField.Input onblur={(event) => {
									event.preventDefault();
								}} />
						</OTPField.Root>
						<button type="button">Outside</button>
			`,
		);

		const root = screen.getByTestId('root');
		const input = screen.getByRole<HTMLInputElement>('textbox');
		const outside = screen.getByRole('button', { name: 'Outside' });

		await act(async () => {
			input.focus();
		});
		expect(root).toHaveAttribute('data-focused', '');

		await act(async () => {
			outside.focus();
		});

		expect(outside).toHaveFocus();
		expect(root).toHaveAttribute('data-focused', '');
	});

	it('moves focus to the next slot when typing the same character into a filled slot', async () => {
		const { user } = await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		await user.keyboard('2');

		expect(document.activeElement).toBe(inputs[2]);
	});

	it.each([
		['ArrowUp', 0],
		['ArrowDown', 4],
	] as const)('moves focus to the field boundary with %s', async (key, targetIndex) => {
		await render(TestOTPField, { props: { defaultValue: '1234' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		expect(fireEvent.keyDown(inputs[1], { key })).toBe(false);
		expect(inputs[targetIndex]).toHaveFocus();
	});

	it('stops propagation when ArrowDown moves focus to the empty end slot', async () => {
		const onKeyDown = vi.fn();

		await render(
			svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { onKeyDown } = $props();</script>
					<div onkeydown={onKeyDown}>
						<TestOTPField defaultValue="1234" />
					</div>
			`,
			{ props: { onKeyDown } },
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		expect(fireEvent.keyDown(inputs[1], { key: 'ArrowDown' })).toBe(false);
		expect(onKeyDown).not.toHaveBeenCalled();
		expect(inputs[4]).toHaveFocus();
	});

	it('keeps focus on the empty end slot with ArrowDown', async () => {
		await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[2].focus();
		});

		expect(fireEvent.keyDown(inputs[2], { key: 'ArrowDown' })).toBe(false);
		expect(inputs[2]).toHaveFocus();
	});

	it('keeps focus on the final slot with ArrowDown when the value is complete', async () => {
		await render(TestOTPField, { props: { defaultValue: '123456' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[5].focus();
		});

		expect(fireEvent.keyDown(inputs[5], { key: 'ArrowDown' })).toBe(false);
		expect(inputs[5]).toHaveFocus();
	});

	it('does not reselect the final slot when typing the same character', async () => {
		const { user } = await render(TestOTPField, { props: { defaultValue: '123456' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
		const lastInput = inputs[5];

		await act(async () => {
			lastInput.focus();
		});

		const select = vi.spyOn(lastInput, 'select');

		try {
			await user.keyboard('6');

			expect(select).not.toHaveBeenCalled();
			expect(lastInput).toHaveFocus();
		} finally {
			select.mockRestore();
		}
	});

	it('moves focus to the first slot with Home', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[3].focus();
		});

		fireEvent.keyDown(inputs[3], { key: 'Home' });

		expect(document.activeElement).toBe(inputs[0]);
	});

	it('moves focus to the empty end slot with End', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[0].focus();
		});

		fireEvent.keyDown(inputs[0], { key: 'End' });

		expect(document.activeElement).toBe(inputs[4]);
	});

	it.each(modifierKeys)(
		'moves focus to the field boundaries with %s + arrow keys',
		async (_, modifierKey) => {
			await render(TestOTPField, { props: { defaultValue: '1234' } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			await act(async () => {
				inputs[2].focus();
			});

			fireEvent.keyDown(inputs[2], { key: 'ArrowLeft', ...modifierKey });
			expect(document.activeElement).toBe(inputs[0]);

			fireEvent.keyDown(inputs[0], { key: 'ArrowRight', ...modifierKey });
			expect(document.activeElement).toBe(inputs[4]);
		},
	);

	it.each(modifierKeys)(
		'moves focus to the field boundaries with %s + arrow keys in RTL',
		async (_, modifierKey) => {
			await render(
				svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
						<DirectionProvider direction="rtl">
							<TestOTPField defaultValue="1234" />
						</DirectionProvider>
				`,
			);

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			await act(async () => {
				inputs[2].focus();
			});

			fireEvent.keyDown(inputs[2], { key: 'ArrowLeft', ...modifierKey });
			expect(document.activeElement).toBe(inputs[4]);

			fireEvent.keyDown(inputs[4], { key: 'ArrowRight', ...modifierKey });
			expect(document.activeElement).toBe(inputs[0]);
		},
	);

	it('keeps arrow and home/end navigation working in readonly mode', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234', readOnly: true } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'ArrowRight' });
		expect(document.activeElement).toBe(inputs[2]);

		fireEvent.keyDown(inputs[2], { key: 'Home' });
		expect(document.activeElement).toBe(inputs[0]);

		fireEvent.keyDown(inputs[0], { key: 'End' });
		expect(document.activeElement).toBe(inputs[4]);

		fireEvent.keyDown(inputs[4], { key: 'ArrowUp' });
		expect(document.activeElement).toBe(inputs[0]);

		fireEvent.keyDown(inputs[0], { key: 'ArrowDown' });
		expect(document.activeElement).toBe(inputs[4]);
	});

	it('leaves vertical arrow navigation unhandled in disabled mode', async () => {
		const onKeyDown = vi.fn();

		await render(
			svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte'; let { onKeyDown } = $props();</script>
					<div onkeydown={onKeyDown}>
						<TestOTPField defaultValue="12" disabled />
					</div>
			`,
			{ props: { onKeyDown } },
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		const arrowUpEvent = new KeyboardEvent('keydown', {
			bubbles: true,
			cancelable: true,
			key: 'ArrowUp',
		});
		const arrowDownEvent = new KeyboardEvent('keydown', {
			bubbles: true,
			cancelable: true,
			key: 'ArrowDown',
		});

		expect(inputs[1].dispatchEvent(arrowUpEvent)).toBe(true);
		expect(inputs[1].dispatchEvent(arrowDownEvent)).toBe(true);
		expect(onKeyDown).toHaveBeenCalledTimes(2);
	});

	it('blocks Delete and Backspace from changing the value in readonly mode', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234', readOnly: true } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'Delete' });
		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);

		fireEvent.keyDown(inputs[1], { key: 'Backspace' });
		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('blocks paste from changing the value in readonly mode', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234', readOnly: true } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		pasteText(inputs[1], '99');

		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('warns in development when clipboard text cannot be read during paste handling', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(TestOTPField, { props: { defaultValue: '12' } });

			const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

			await act(async () => {
				inputs[1].focus();
			});

			pasteWithError(inputs[1], new DOMException('Blocked', 'SecurityError'));

			expect(inputs.map((input) => input.value)).toEqual(['1', '2', '', '', '', '']);
			expect(warnSpy).toHaveBeenCalledTimes(1);
			expect(warnSpy.mock.calls[0]?.[0]).toContain(
				'Base UI: <OTPField.Input> could not read clipboard text during paste handling.',
			);
		} finally {
			warnSpy.mockRestore();
		}
	});

	it('ignores a paste event when clipboard text is unavailable', async () => {
		await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');
		const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });

		expect(inputs[1].dispatchEvent(pasteEvent)).toBe(false);
		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '', '', '', '']);
	});

	it('allows tabbing out of the field from the active slot', async () => {
		const { user } = await render(
			svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
						<TestOTPField />
						<button type="button">Next</button>
			`,
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[0].focus();
		});

		fireEvent.input(inputs[0], { target: { value: '1' } });
		expect(document.activeElement).toBe(inputs[1]);

		await user.tab();

		expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
	});

	it('deletes the current character and moves focus to the previous slot on backspace', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'Backspace' });

		expect(inputs.map((input) => input.value)).toEqual(['1', '3', '4', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('deletes the previous filled slot when backspacing on an empty non-first slot', async () => {
		await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[2].focus();
		});

		fireEvent.keyDown(inputs[2], { key: 'Backspace' });

		expect(inputs.map((input) => input.value)).toEqual(['1', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it.each(modifierKeys)('clears all slots with %s + Backspace', async (_, modifierKey) => {
		await render(TestOTPField, { props: { defaultValue: '1234' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[2].focus();
		});

		fireEvent.keyDown(inputs[2], { key: 'Backspace', ...modifierKey });

		expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('keeps focus in place when backspace is canceled', async () => {
		await render(TestOTPField, {
			props: {
				defaultValue: '1234',
				onValueChange: (_, eventDetails) => {
					eventDetails.cancel();
				},
			},
		});

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'Backspace' });

		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '3', '4', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
	});

	it('deletes the current character with Delete without moving focus', async () => {
		await render(TestOTPField, { props: { defaultValue: '1234' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'Delete' });

		expect(inputs.map((input) => input.value)).toEqual(['1', '3', '4', '', '', '']);
		expect(document.activeElement).toBe(inputs[1]);
		expect(inputs[1].selectionStart).toBe(0);
		expect(inputs[1].selectionEnd).toBe(1);
	});

	it('selects the previous slot value after backspacing into the first slot', async () => {
		await render(TestOTPField, { props: { defaultValue: '12' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[1].focus();
		});

		fireEvent.keyDown(inputs[1], { key: 'Backspace' });

		expect(document.activeElement).toBe(inputs[0]);
		expect(inputs[0].selectionStart).toBe(0);
		expect(inputs[0].selectionEnd).toBe(1);
	});

	it('keeps focus in place when paste is canceled', async () => {
		await render(TestOTPField, {
			props: {
				onValueChange: (_, eventDetails) => {
					eventDetails.cancel();
				},
			},
		});

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[0].focus();
		});

		pasteText(inputs[0], '1234');

		expect(inputs.map((input) => input.value)).toEqual(['', '', '', '', '', '']);
		expect(document.activeElement).toBe(inputs[0]);
	});

	it('replaces values from the middle when pasting into a later slot', async () => {
		await render(TestOTPField, { props: { defaultValue: '123456' } });

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		await act(async () => {
			inputs[2].focus();
		});

		pasteText(inputs[2], '99');

		expect(inputs.map((input) => input.value)).toEqual(['1', '2', '9', '9', '5', '6']);
		expect(document.activeElement).toBe(inputs[4]);
	});

	it('marks each input as complete when all slots are filled', async () => {
		await render(TestOTPField, { props: { defaultValue: '123456' } });

		screen.getAllByRole<HTMLInputElement>('textbox').forEach((input) => {
			expect(input).toHaveAttribute('data-complete', '');
		});
	});

	it('adds disabled and readonly state attributes to each slot', async () => {
		const { setProps } = await render(TestOTPField, {
			props: { disabled: true, readOnly: undefined },
		});

		screen.getAllByRole<HTMLInputElement>('textbox').forEach((input) => {
			expect(input).toHaveAttribute('data-disabled', '');
		});

		await setProps({ disabled: undefined, readOnly: true });

		screen.getAllByRole<HTMLInputElement>('textbox').forEach((input) => {
			expect(input).toHaveAttribute('data-readonly', '');
		});
	});

	it('applies the Field label to every slot', async () => {
		await render(
			svelte`
					<script lang="ts">import TestOTPField from './fixtures/TestOTPField.svelte';</script>
					<Field.Root>
						<Field.Label data-testid="label">Verification code</Field.Label>
						<Field.Description data-testid="description">Enter the code.</Field.Description>
						<TestOTPField />
					</Field.Root>
			`,
		);

		const label = screen.getByTestId('label');
		const description = screen.getByTestId('description');
		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		inputs.forEach((input) => {
			expect(input).toHaveAttribute('aria-labelledby', label.id);
			expect(input).not.toHaveAttribute('aria-describedby', description.id);
		});
	});

	it('applies a native label to every slot', async () => {
		await render(
			svelte`
					<script lang="ts">let { OTP_LENGTH } = $props();</script>
						<label for="verification-code">Verification code</label>
						<OTPField.Root id="verification-code" length={OTP_LENGTH}>
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
						</OTPField.Root>
			`,
			{ props: { OTP_LENGTH } },
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		inputs.forEach((input) => {
			expect(input).toHaveAccessibleName('Verification code');
		});
	});

	it('keeps the shared label on the first slot even if an aria-label is provided', async () => {
		await render(
			svelte`
					<script lang="ts">let { OTP_LENGTH } = $props();</script>
						<label for="verification-code">Verification code</label>
						<OTPField.Root id="verification-code" length={OTP_LENGTH}>
							<OTPField.Input aria-label="Character 1 of 6" />
							<OTPField.Input aria-label="Character 2 of 6" />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
						</OTPField.Root>
			`,
			{ props: { OTP_LENGTH } },
		);

		const inputs = screen.getAllByRole<HTMLInputElement>('textbox');

		expect(inputs[0]).toHaveAccessibleName('Verification code');
		expect(inputs[0]).not.toHaveAttribute('aria-label', 'Character 1 of 6');
		expect(inputs[1]).toHaveAttribute('aria-label', 'Character 2 of 6');
	});

	it('warns when aria-label is provided on the first slot without an associated label', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(
				svelte`
						<script lang="ts">let { OTP_LENGTH } = $props();</script>
						<OTPField.Root length={OTP_LENGTH}>
							<OTPField.Input aria-label="Character 1 of 6" />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
							<OTPField.Input />
						</OTPField.Root>
				`,
				{ props: { OTP_LENGTH } },
			);

			expect(warnSpy).toHaveBeenCalledTimes(1);
			expect(warnSpy.mock.calls[0]?.[0]).toContain(
				'Base UI: <OTPField.Input> ignores `aria-label` on the first input.',
			);
		} finally {
			warnSpy.mockRestore();
		}
	});

	it('does not warn for a first-slot aria-label when a native label is associated', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(
				svelte`
						<script lang="ts">let { OTP_LENGTH } = $props();</script>
							<label for="verification-code">Verification code</label>
							<OTPField.Root id="verification-code" length={OTP_LENGTH}>
								<OTPField.Input aria-label="Character 1 of 6" />
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
							</OTPField.Root>
				`,
				{ props: { OTP_LENGTH } },
			);

			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			warnSpy.mockRestore();
		}
	});

	it('does not warn for a first-slot aria-label when Field.Label is associated', async () => {
		const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

		try {
			await render(
				svelte`
						<script lang="ts">let { OTP_LENGTH } = $props();</script>
						<Field.Root>
							<Field.Label>Verification code</Field.Label>
							<OTPField.Root length={OTP_LENGTH}>
								<OTPField.Input aria-label="Character 1 of 6" />
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
								<OTPField.Input />
							</OTPField.Root>
						</Field.Root>
				`,
				{ props: { OTP_LENGTH } },
			);

			expect(warnSpy).not.toHaveBeenCalled();
		} finally {
			warnSpy.mockRestore();
		}
	});

	it('throws a descriptive error when rendered outside <OTPField.Root>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<OTPField.Input />
			`),
			).rejects.toThrow(
				'Base UI: OTPFieldRootContext is missing. OTPField parts must be placed within <OTPField.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
