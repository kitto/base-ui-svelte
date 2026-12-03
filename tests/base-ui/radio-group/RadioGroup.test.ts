// Ported from mui/base-ui packages/react/src/radio-group/RadioGroup.test.tsx @ v1.9.0
// React's `onSubmit` is the DOM `onsubmit` prop here. A React object `inputRef` is a function
// binding (`bind:inputRef={get, set}`) that writes `refs.current`.
import { expect, vi, describe, it } from 'vitest';
import { RadioGroup, type RadioGroupChangeEventDetails } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
} from '../../utils/index.js';

describe('<RadioGroup />', () => {
	const { render } = createRenderer();

	describeConformance(RadioGroup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
	}));

	describe('extra props', () => {
		it('can override the built-in attributes', async () => {
			const { container } = await render(svelte`<RadioGroup role="switch" />`);
			expect(container.firstElementChild as HTMLElement).toHaveAttribute('role', 'switch');
		});
	});

	describe('prop: id', () => {
		it('is forwarded to the root element', async () => {
			await render(svelte`<RadioGroup id="group-id" />`);

			expect(screen.getByRole('radiogroup')).toHaveAttribute('id', 'group-id');
		});
	});

	describe('prop: onValueChange', () => {
		it('should call onValueChange when an item is clicked', async () => {
			const handleChange = vi.fn();
			await render(
				svelte`
					<script lang="ts">let { handleChange } = $props();</script>
					<RadioGroup onValueChange={handleChange}>
						<Radio.Root value="a" data-testid="item" />
					</RadioGroup>
				`,
				{ props: { handleChange } },
			);

			const item = screen.getByTestId('item');

			fireEvent.click(item);

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0][0]).toBe('a');
		});

		it('should report keyboard modifier event properties when calling onCheckedChange', async () => {
			const handleChange = vi.fn(
				(_value: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails,
			);

			const { user } = await render(
				svelte`
					<script lang="ts">let { handleChange } = $props();</script>
					<RadioGroup onValueChange={handleChange}>
						<Radio.Root value="a" data-testid="item" />
					</RadioGroup>
				`,
				{ props: { handleChange } },
			);

			const item = screen.getByTestId('item');

			await user.keyboard('{Shift>}');
			await user.click(item);
			await user.keyboard('{/Shift}');

			expect(handleChange.mock.calls.length).toBe(1);
			expect((handleChange.mock.results[0].value.event as MouseEvent).shiftKey).toBe(true);
		});

		it('should select an item with Space on keyup', async () => {
			const handleChange = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { handleChange } = $props();</script>
					<RadioGroup onValueChange={handleChange}>
						<Radio.Root value="a" data-testid="item" />
					</RadioGroup>
				`,
				{ props: { handleChange } },
			);

			const item = screen.getByTestId('item');

			await act(() => {
				item.focus();
			});

			await user.keyboard('[Space>]');

			expect(handleChange).not.toHaveBeenCalled();

			await user.keyboard('[/Space]');

			expect(handleChange).toHaveBeenCalledOnce();
			expect(handleChange).toHaveBeenLastCalledWith('a', expect.anything());
		});

		it('should not select an item with Enter', async () => {
			const handleChange = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { handleChange } = $props();</script>
					<RadioGroup onValueChange={handleChange}>
						<Radio.Root value="a" data-testid="item" />
					</RadioGroup>
				`,
				{ props: { handleChange } },
			);

			const item = screen.getByTestId('item');

			await act(() => {
				item.focus();
			});

			await user.keyboard('[Enter]');

			expect(handleChange).not.toHaveBeenCalled();
			expect(item).toHaveAttribute('aria-checked', 'false');
		});

		it('does not change state when canceled via a root click', async () => {
			const { user } = await render(svelte`
				<Field.Root>
					<RadioGroup onValueChange={(_: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails.cancel()}>
						<Radio.Root value="a" data-testid="item" />
					</RadioGroup>
				</Field.Root>
			`);

			const group = screen.getByRole('radiogroup');
			const item = screen.getByTestId('item');
			const input = document.querySelector<HTMLInputElement>('input[type="radio"]');

			await user.click(item);

			expect(item).toHaveAttribute('aria-checked', 'false');
			expect(input?.checked).toBe(false);
			expect(group).not.toHaveAttribute('data-touched');
			expect(group).not.toHaveAttribute('data-dirty');
			expect(group).not.toHaveAttribute('data-filled');
		});

		it('does not change state when canceled via a hidden input click', async () => {
			const { user } = await render(svelte`
				<Field.Root>
					<RadioGroup onValueChange={(_: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails.cancel()}>
						<Radio.Root value="a" data-testid="item" />
					</RadioGroup>
				</Field.Root>
			`);

			const group = screen.getByRole('radiogroup');
			const item = screen.getByTestId('item');
			const input = document.querySelector<HTMLInputElement>('input[type="radio"]');

			expect(input).not.toBe(null);
			if (!input) {
				return;
			}

			await user.click(input);

			expect(item).toHaveAttribute('aria-checked', 'false');
			expect(input.checked).toBe(false);
			expect(group).not.toHaveAttribute('data-touched');
			expect(group).not.toHaveAttribute('data-dirty');
			expect(group).not.toHaveAttribute('data-filled');
		});

		it('keeps the previously checked radio checked when a change is canceled', async () => {
			const { user } = await render(svelte`
				<RadioGroup
					name="choice"
					defaultValue="a"
					onValueChange={(_: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails.cancel()}
				>
					<Radio.Root value="a" data-testid="a" />
					<Radio.Root value="b" data-testid="b" />
				</RadioGroup>
			`);

			const a = screen.getByTestId('a');
			const inputs = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

			expect(inputs[0]?.checked).toBe(true);

			await user.click(screen.getByTestId('b'));

			expect(a).toHaveAttribute('aria-checked', 'true');
			expect(inputs[0]?.checked).toBe(true);
			expect(inputs[1]?.checked).toBe(false);
		});

		it('keeps the previously checked radio checked when a change is canceled in an external form', async () => {
			const { user } = await render(svelte`
				<form id="external-form"></form>
				<RadioGroup
					name="choice"
					form="external-form"
					defaultValue="a"
					onValueChange={(_: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails.cancel()}
				>
					<Radio.Root value="a" data-testid="a" />
					<Radio.Root value="b" data-testid="b" />
				</RadioGroup>
			`);

			const inputs = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

			expect(inputs[0]?.form?.id).toBe('external-form');

			await user.click(screen.getByTestId('b'));

			expect(inputs[0]?.checked).toBe(true);
			expect(inputs[1]?.checked).toBe(false);
		});

		it('does not change state when canceled via arrow key navigation', async () => {
			const { user } = await render(svelte`
				<Field.Root>
					<RadioGroup onValueChange={(_: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails.cancel()}>
						<Radio.Root value="a" data-testid="a" />
						<Radio.Root value="b" data-testid="b" />
					</RadioGroup>
				</Field.Root>
			`);

			const group = screen.getByRole('radiogroup');
			const a = screen.getByTestId('a');
			const b = screen.getByTestId('b');
			const inputs = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

			await act(() => {
				a.focus();
			});

			await user.keyboard('{ArrowDown}');

			expect(b).toHaveFocus();
			expect(a).toHaveAttribute('aria-checked', 'false');
			expect(b).toHaveAttribute('aria-checked', 'false');
			expect(inputs[0]?.checked).toBe(false);
			expect(inputs[1]?.checked).toBe(false);
			expect(group).not.toHaveAttribute('data-touched');
			expect(group).not.toHaveAttribute('data-dirty');
			expect(group).not.toHaveAttribute('data-filled');
		});
	});

	describe('prop: disabled', () => {
		it('should have the `aria-disabled` attribute', async () => {
			await render(svelte`
				<RadioGroup disabled>
					<Radio.Root value="a" />
				</RadioGroup>
			`);
			expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByRole('radio')).toHaveAttribute('data-disabled');
			const input = document.querySelector('input[type="radio"]');
			expect(input).toHaveAttribute('disabled');
		});

		it('should not have the aria attribute when `disabled` is not set', async () => {
			await render(svelte`<RadioGroup />`);
			expect(screen.getByRole('radiogroup')).not.toHaveAttribute('aria-disabled');
		});

		it('should not change its state when clicked', async () => {
			await render(svelte`
				<RadioGroup disabled>
					<Radio.Root value="" data-testid="item" />
				</RadioGroup>
			`);

			const item = screen.getByTestId('item');

			expect(item).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(item);

			expect(item).toHaveAttribute('aria-checked', 'false');
		});
	});

	describe('prop: readOnly', () => {
		it('should have the `aria-readonly` attribute', async () => {
			await render(svelte`<RadioGroup readOnly />`);
			const group = screen.getByRole('radiogroup');
			expect(group).toHaveAttribute('aria-readonly', 'true');
		});

		it('should not have the aria attribute when `readOnly` is not set', async () => {
			await render(svelte`<RadioGroup />`);
			const group = screen.getByRole('radiogroup');
			expect(group).not.toHaveAttribute('aria-readonly');
		});

		it('should not change its state when clicked', async () => {
			await render(svelte`
				<RadioGroup readOnly>
					<Radio.Root value="" data-testid="item" />
				</RadioGroup>
			`);

			const item = screen.getByTestId('item');

			expect(item).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(item);

			expect(item).toHaveAttribute('aria-checked', 'false');
		});
	});

	it('should update its state if the underlying input is toggled', async () => {
		await render(svelte`
			<RadioGroup data-testid="root">
				<Radio.Root value="" data-testid="item" />
			</RadioGroup>
		`);

		const group = screen.getByTestId('root');
		const item = screen.getByTestId('item');

		const input = group.querySelector<HTMLInputElement>('input')!;

		fireEvent.click(input);

		expect(item).toHaveAttribute('aria-checked', 'true');
	});

	it('should place the style hooks on the root and subcomponents', async () => {
		await render(svelte`
			<RadioGroup defaultValue="1" disabled readOnly required>
				<Radio.Root value="1" data-testid="item">
					<Radio.Indicator data-testid="indicator" />
				</Radio.Root>
			</RadioGroup>
		`);

		const root = screen.getByRole('radiogroup');
		const item = screen.getByTestId('item');
		const indicator = screen.getByTestId('indicator');

		expect(root).toHaveAttribute('data-disabled', '');
		expect(root).toHaveAttribute('data-readonly', '');
		expect(root).toHaveAttribute('data-required', '');

		expect(item).toHaveAttribute('data-checked', '');
		expect(item).toHaveAttribute('data-disabled', '');
		expect(item).toHaveAttribute('data-readonly', '');
		expect(item).toHaveAttribute('data-required', '');

		expect(indicator).toHaveAttribute('data-checked', '');
		expect(indicator).toHaveAttribute('data-disabled', '');
		expect(indicator).toHaveAttribute('data-readonly', '');
		expect(indicator).toHaveAttribute('data-required', '');
	});

	it('should set the name attribute on each radio input', async () => {
		await render(svelte`
			<RadioGroup name="radio-group">
				<Radio.Root value="a" data-testid="radio" />
			</RadioGroup>
		`);
		const radio = screen.getByTestId('radio');
		const input = radio.nextElementSibling as HTMLInputElement;

		expect(input).toHaveAttribute('name', 'radio-group');
		expect(input).toHaveAttribute('value', 'a');
	});

	it('points inputRef to the checked radio input when present', async () => {
		const groupInputRef: { current: HTMLInputElement | null } = { current: null };

		await render(
			svelte`
				<script lang="ts">let { refs } = $props();</script>
				<RadioGroup defaultValue="a" bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					<Radio.Root value="a" data-testid="radio-a" />
					<Radio.Root value="b" data-testid="radio-b" />
				</RadioGroup>
			`,
			{ props: { refs: groupInputRef } },
		);

		const radioA = screen.getByTestId('radio-a');
		const radioB = screen.getByTestId('radio-b');
		const inputA = radioA.nextElementSibling as HTMLInputElement;
		const inputB = radioB.nextElementSibling as HTMLInputElement;

		expect(groupInputRef.current).toBe(inputA);

		fireEvent.click(radioB);

		expect(groupInputRef.current).toBe(inputB);
	});

	it('allows reading inputRef.current in an effect', async () => {
		const observed: { value: string | null } = { value: null };

		await render(
			svelte`
				<script lang="ts">
					let { observed } = $props();
					let inputRef = $state<HTMLInputElement | null>(null);

					$effect(() => {
						observed.value = inputRef?.value ?? null;
					});
				</script>
				<RadioGroup defaultValue="a" bind:inputRef>
					<Radio.Root value="a" />
					<Radio.Root value="b" />
				</RadioGroup>
			`,
			{ props: { observed } },
		);

		expect(observed.value).toBe('a');
	});

	it('supports inputRef as a function', async () => {
		const inputRefSpy = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { inputRefSpy } = $props();</script>
				<RadioGroup defaultValue="a" bind:inputRef={() => undefined, inputRefSpy}>
					<Radio.Root value="a" data-testid="radio-a" />
					<Radio.Root value="b" data-testid="radio-b" />
				</RadioGroup>
			`,
			{ props: { inputRefSpy } },
		);

		const radioA = screen.getByTestId('radio-a');
		const radioB = screen.getByTestId('radio-b');
		const inputA = radioA.nextElementSibling as HTMLInputElement;
		const inputB = radioB.nextElementSibling as HTMLInputElement;

		fireEvent.click(radioB);

		expect(inputRefSpy.mock.calls.some((args) => args[0] === inputA)).toBe(true);
		expect(inputRefSpy.mock.calls.some((args) => args[0] === inputB)).toBe(true);
		expect(inputRefSpy.mock.lastCall?.[0]).toBe(inputB);
	});

	it('does not detach a stable inputRef callback on unrelated re-renders', async () => {
		const inputRefSpy = vi.fn();

		await render(
			svelte`
				<script lang="ts">
					let { inputRefSpy } = $props();
					let count = $state(0);
				</script>
				<RadioGroup bind:inputRef={() => undefined, inputRefSpy} data-count={count}>
					<Radio.Root value="a" data-testid="radio-a" />
				</RadioGroup>
				<button type="button" onclick={() => (count += 1)}>Re-render</button>
			`,
			{ props: { inputRefSpy } },
		);

		const callCountAfterMount = inputRefSpy.mock.calls.length;

		fireEvent.click(screen.getByText('Re-render'));

		expect(inputRefSpy).toHaveBeenCalledTimes(callCountAfterMount);
	});

	// DIVERGENCE: `inputRef` is a bindable element. A binding cannot be pointed at a different ref
	// object, so there is no previous ref to transfer from or detach.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('transfers the current input when the object inputRef changes', () => {});

	// DIVERGENCE: `inputRef` is a bindable element. React callback refs and their cleanup functions
	// have no Svelte counterpart.
	// oxlint-disable-next-line vitest/no-disabled-tests, vitest/expect-expect
	it.skip.each([false, true])(
		'detaches the previous callback inputRef when it changes (cleanup: %s)',
		() => {},
	);

	// DIVERGENCE: relies on React ref cleanup functions; `inputRef` is a bindable element.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('cleans up inputRef bindings when selecting, clearing, and unmounting', () => {});

	it('detaches inputRef when an initially disabled radio is enabled and then unmounted', async () => {
		const inputRef: { current: HTMLInputElement | null } = { current: null };
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { refs, disabled, show } = $props();</script>
				<RadioGroup bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					{#if show}
						<Radio.Root value="a" {disabled} />
					{/if}
				</RadioGroup>
			`,
			{ props: { refs: inputRef, disabled: true, show: true } },
		);
		expect(inputRef.current).toBe(null);

		await setProps({ disabled: false });
		expect(inputRef.current).toHaveAttribute('value', 'a');

		await setProps({ show: false });
		expect(inputRef.current).toBe(null);
	});

	it('skips disabled radios when assigning inputRef', async () => {
		const groupInputRef: { current: HTMLInputElement | null } = { current: null };

		await render(
			svelte`
				<script lang="ts">let { refs } = $props();</script>
				<RadioGroup bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					<Radio.Root value="a" disabled data-testid="radio-a" />
					<Radio.Root value="b" data-testid="radio-b" />
				</RadioGroup>
			`,
			{ props: { refs: groupInputRef } },
		);

		const inputB = (screen.getByTestId('radio-b').nextElementSibling ??
			null) as HTMLInputElement | null;

		expect(groupInputRef.current).toBe(inputB);
	});

	it('points inputRef to the first radio input when nativeButton wraps a button', async () => {
		const groupInputRef: { current: HTMLInputElement | null } = { current: null };

		await render(
			svelte`
				<script lang="ts">let { refs } = $props();</script>
				<RadioGroup bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					<Radio.Root nativeButton value="a">
						{#snippet render(props: Record<string, unknown>)}
							<label>
								<button {...props} data-testid="radio-a"></button>
								<span>Label A</span>
							</label>
						{/snippet}
					</Radio.Root>
					<Radio.Root nativeButton value="b">
						{#snippet render(props: Record<string, unknown>)}
							<label>
								<button {...props} data-testid="radio-b"></button>
								<span>Label B</span>
							</label>
						{/snippet}
					</Radio.Root>
				</RadioGroup>
			`,
			{ props: { refs: groupInputRef } },
		);

		const inputs = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');
		expect(inputs.length).toBe(2);
		expect(groupInputRef.current).toBe(inputs[0]);
	});

	it('keeps inputRef pointing to the first radio when the value is cleared', async () => {
		const groupInputRef: { current: HTMLInputElement | null } = { current: null };

		await render(
			svelte`
				<script lang="ts">
					let { refs } = $props();
					let value = $state<string | null>('a');
				</script>
				<RadioGroup {value} bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					<Radio.Root value="a" data-testid="radio-a" />
					<Radio.Root value="b" data-testid="radio-b" />
				</RadioGroup>
				<button type="button" onclick={() => (value = null)}>Clear</button>
			`,
			{ props: { refs: groupInputRef } },
		);

		const radioA = screen.getByTestId('radio-a');
		const inputA = radioA.nextElementSibling as HTMLInputElement;

		expect(groupInputRef.current).toBe(inputA);

		fireEvent.click(screen.getByText('Clear'));

		expect(groupInputRef.current).toBe(inputA);
	});

	it('detaches inputRef when its current radio unmounts', async () => {
		const groupInputRef: { current: HTMLInputElement | null } = { current: null };

		await render(
			svelte`
				<script lang="ts">
					let { refs } = $props();
					let showFirst = $state(true);
				</script>
				<RadioGroup bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					{#if showFirst}
						<Radio.Root value="a" data-testid="radio-a" />
					{/if}
					<Radio.Root value="b" data-testid="radio-b" />
				</RadioGroup>
				<button type="button" onclick={() => (showFirst = false)}>Remove first</button>
			`,
			{ props: { refs: groupInputRef } },
		);

		const inputA = screen.getByTestId('radio-a').nextElementSibling as HTMLInputElement;

		expect(groupInputRef.current).toBe(inputA);

		fireEvent.click(screen.getByText('Remove first'));

		expect(groupInputRef.current).toBe(null);
	});

	it('detaches inputRef when a radio selected after mount unmounts', async () => {
		const groupInputRef: { current: HTMLInputElement | null } = { current: null };

		await render(
			svelte`
				<script lang="ts">
					let { refs } = $props();
					let showSecond = $state(true);
				</script>
				<RadioGroup bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
					<Radio.Root value="a" data-testid="radio-a" />
					{#if showSecond}
						<Radio.Root value="b" data-testid="radio-b" />
					{/if}
				</RadioGroup>
				<button type="button" onclick={() => (showSecond = false)}>Remove second</button>
			`,
			{ props: { refs: groupInputRef } },
		);

		const inputA = screen.getByTestId('radio-a').nextElementSibling as HTMLInputElement;
		const inputB = screen.getByTestId('radio-b').nextElementSibling as HTMLInputElement;

		expect(groupInputRef.current).toBe(inputA);

		fireEvent.click(screen.getByTestId('radio-b'));
		expect(groupInputRef.current).toBe(inputB);

		fireEvent.click(screen.getByText('Remove second'));
		expect(groupInputRef.current).toBe(null);
	});

	it.skipIf(isJSDOM)(
		'should return null when no radio is selected (matching native behavior)',
		async () => {
			const handleFormData = vi.fn();
			await render(
				svelte`
					<script lang="ts">let { handleFormData } = $props();</script>
					<form
						onsubmit={(event) => {
							event.preventDefault();
							const formData = new FormData(event.currentTarget);
							handleFormData(formData.get('test-group'));
						}}
					>
						<RadioGroup name="test-group">
							<Radio.Root value="option-a" />
							<Radio.Root value="option-b" />
						</RadioGroup>
						<button type="submit">Submit</button>
					</form>
				`,
				{ props: { handleFormData } },
			);

			const submitButton = screen.getByRole('button');
			submitButton.click();
			expect(handleFormData).toHaveBeenCalledWith(null);
		},
	);

	it.skipIf(isJSDOM)('should return null in form data when no radio is selected', async () => {
		await render(svelte`
			<form data-testid="form">
				<RadioGroup name="group">
					<Radio.Root value="a" />
					<Radio.Root value="b" />
					<Radio.Root value="c" />
				</RadioGroup>
			</form>
		`);

		const form = screen.getByTestId('form') as HTMLFormElement;
		const formData = new FormData(form);
		expect(formData.get('group')).toBe(null);
	});

	it.skipIf(isJSDOM)('should include selected radio value in form data', async () => {
		await render(svelte`
			<form data-testid="form">
				<RadioGroup name="group">
					<Radio.Root value="a" data-testid="radio-a" />
					<Radio.Root value="b" />
					<Radio.Root value="c" />
				</RadioGroup>
			</form>
		`);

		const radio = screen.getByTestId('radio-a');
		const form = screen.getByTestId('form') as HTMLFormElement;

		await act(async () => {
			radio.click();
		});

		const formData = new FormData(form);
		expect(formData.get('group')).toBe('a');
	});

	it('should automatically select radio upon navigation', async () => {
		const { user } = await render(svelte`
			<Field.Root>
				<RadioGroup>
					<Radio.Root value="a" data-testid="a" />
					<Radio.Root value="b" data-testid="b" />
				</RadioGroup>
			</Field.Root>
		`);

		const group = screen.getByRole('radiogroup');
		const a = screen.getByTestId('a');
		const b = screen.getByTestId('b');

		await act(() => {
			a.focus();
		});

		expect(group).not.toHaveAttribute('data-touched');
		expect(a).toHaveAttribute('aria-checked', 'false');

		await user.keyboard('{ArrowDown}');

		expect(a).toHaveAttribute('aria-checked', 'false');

		expect(b).toHaveFocus();
		expect(b).toHaveAttribute('aria-checked', 'true');
		expect(group).toHaveAttribute('data-touched', '');
	});

	describe('should manage arrow key navigation', () => {
		it.each(['metaKey', 'ctrlKey', 'altKey', 'single'])(
			'does not select on refocus after an ignored arrow (%s)',
			async (scenario) => {
				const onValueChange = vi.fn();

				const { user } = await render(
					svelte`
						<script lang="ts">let { onValueChange, scenario } = $props();</script>
						<RadioGroup {onValueChange}>
							<Radio.Root value="a" aria-label="A" />
							<Radio.Root value="b" aria-label="B" disabled={scenario === 'single'} />
						</RadioGroup>
						<button>Outside</button>
					`,
					{ props: { onValueChange, scenario } },
				);

				const radio = screen.getByRole('radio', { name: 'A' });

				await act(() => radio.focus());

				fireEvent.keyDown(radio, {
					key: 'ArrowDown',
					...(scenario === 'single' ? {} : { [scenario]: true }),
				});

				expect(radio).toHaveFocus();
				expect(radio).toHaveAttribute('aria-checked', 'false');

				await user.tab();

				expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();

				await user.tab({ shift: true });

				expect(radio).toHaveFocus();
				expect(radio).toHaveAttribute('aria-checked', 'false');
				expect(onValueChange).not.toHaveBeenCalled();
			},
		);

		describe.each([
			{ direction: 'ltr', horizontalNextKey: 'ArrowRight', horizontalPrevKey: 'ArrowLeft' },
			{ direction: 'rtl', horizontalNextKey: 'ArrowLeft', horizontalPrevKey: 'ArrowRight' },
		] as const)('direction: $direction', ({ direction, horizontalNextKey, horizontalPrevKey }) => {
			it.skipIf(isJSDOM && direction === 'rtl')('moves focus with arrow keys and Tab', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { direction } = $props();</script>
						<DirectionProvider {direction}>
							<button data-testid="before"></button>
							<RadioGroup>
								<Radio.Root value="a" data-testid="a" />
								<Radio.Root value="b" data-testid="b" />
								<Radio.Root value="c" data-testid="c" />
							</RadioGroup>
							<button data-testid="after"></button>
						</DirectionProvider>
					`,
					{ props: { direction } },
				);

				const a = screen.getByTestId('a');
				const b = screen.getByTestId('b');
				const c = screen.getByTestId('c');
				const after = screen.getByTestId('after');

				await act(() => {
					a.focus();
				});

				expect(a).toHaveFocus();

				await user.keyboard('{ArrowDown}');

				expect(b).toHaveFocus();

				await user.keyboard('{ArrowDown}');

				expect(c).toHaveFocus();

				await user.keyboard('{ArrowDown}');

				expect(a).toHaveFocus();

				await user.keyboard('{ArrowUp}');

				expect(c).toHaveFocus();

				await user.keyboard('{ArrowUp}');

				expect(b).toHaveFocus();

				await user.keyboard('{ArrowUp}');

				expect(a).toHaveFocus();

				await user.keyboard(`{${horizontalPrevKey}}`);

				expect(c).toHaveFocus();

				await user.keyboard(`{${horizontalNextKey}}`);

				expect(a).toHaveFocus();

				await user.tab();

				expect(after).toHaveFocus();

				await user.tab({ shift: true });

				expect(a).toHaveFocus();

				await user.keyboard(`{${horizontalPrevKey}}`);

				expect(c).toHaveFocus();

				await user.tab({ shift: true });
				await user.tab();

				expect(c).toHaveFocus();
			});

			describe('modifier keys', () => {
				it.skipIf(isJSDOM && direction === 'rtl')(
					'when Shift is pressed arrow keys move focus normally',
					async () => {
						const { user } = await render(
							svelte`
								<script lang="ts">let { direction } = $props();</script>
								<DirectionProvider {direction}>
									<RadioGroup>
										<Radio.Root value="a" data-testid="a" />
										<Radio.Root value="b" data-testid="b" />
										<Radio.Root value="c" data-testid="c" />
									</RadioGroup>
								</DirectionProvider>
							`,
							{ props: { direction } },
						);

						const a = screen.getByTestId('a');
						const b = screen.getByTestId('b');
						const c = screen.getByTestId('c');

						await user.keyboard('{Tab}');
						expect(a).toHaveFocus();

						await user.keyboard(`{Shift>}{${horizontalNextKey}}`);
						expect(b).toHaveFocus();

						await user.keyboard('{Shift>}{ArrowDown}');
						expect(c).toHaveFocus();
					},
				);
			});
		});
	});

	describe('item removal', () => {
		// DIVERGENCE: `value` is bindable, so arrowing onto "c" writes "c" back to the unbound
		// `value="b"` prop and "c" becomes the checked radio. Base UI keeps "b" checked.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('moves the tab stop to the checked radio when the highlighted radio is removed', async () => {
			const { setProps, user } = await render(
				svelte`
					<script lang="ts">let { showLast } = $props();</script>
					<RadioGroup value="b">
						<Radio.Root value="a" data-testid="a" />
						<Radio.Root value="b" data-testid="b" />
						{#if showLast}
							<Radio.Root value="c" data-testid="c" />
						{/if}
					</RadioGroup>
				`,
				{ props: { showLast: true } },
			);

			await act(async () => {
				screen.getByTestId('b').focus();
			});

			await user.keyboard('{ArrowDown}');

			expect(screen.getByTestId('c')).toHaveAttribute('tabindex', '0');

			await setProps({ showLast: false });

			expect(screen.getByTestId('a')).toHaveAttribute('tabindex', '-1');
			expect(screen.getByTestId('b')).toHaveAttribute('tabindex', '0');
		});
	});

	describe('style hooks', () => {
		it('should apply data-checked and data-unchecked to radio root and indicator', async () => {
			await render(svelte`
				<RadioGroup>
					<Radio.Root value="a" data-testid="a">
						<Radio.Indicator keepMounted data-testid="indicator-a" />
					</Radio.Root>
					<Radio.Root value="b" data-testid="b">
						<Radio.Indicator keepMounted data-testid="indicator-b" />
					</Radio.Root>
				</RadioGroup>
			`);

			const a = screen.getByTestId('a');
			const b = screen.getByTestId('b');
			const indicatorA = screen.getByTestId('indicator-a');
			const indicatorB = screen.getByTestId('indicator-b');

			expect(a).toHaveAttribute('data-unchecked', '');
			expect(indicatorA).toHaveAttribute('data-unchecked', '');

			expect(b).toHaveAttribute('data-unchecked', '');
			expect(indicatorB).toHaveAttribute('data-unchecked', '');

			fireEvent.click(a);

			expect(a).toHaveAttribute('data-checked', '');
			expect(indicatorA).toHaveAttribute('data-checked', '');

			expect(b).toHaveAttribute('data-unchecked', '');
			expect(indicatorB).toHaveAttribute('data-unchecked', '');

			fireEvent.click(b);

			expect(a).toHaveAttribute('data-unchecked', '');
			expect(indicatorA).toHaveAttribute('data-unchecked', '');

			expect(b).toHaveAttribute('data-checked', '');
			expect(indicatorB).toHaveAttribute('data-checked', '');

			fireEvent.click(a);

			expect(a).toHaveAttribute('data-checked', '');
			expect(indicatorA).toHaveAttribute('data-checked', '');

			expect(b).toHaveAttribute('data-unchecked', '');
			expect(indicatorB).toHaveAttribute('data-unchecked', '');
		});
	});

	it('does not forward `value` prop', async () => {
		await render(svelte`
			<RadioGroup value="test" data-testid="radio-group">
				<Radio.Root value="" />
			</RadioGroup>
		`);

		expect(screen.getByTestId('radio-group')).not.toHaveAttribute('value');
	});

	it('sets tabIndex=0 to the correct element initially', async () => {
		await render(svelte`
			<RadioGroup defaultValue="b">
				<Radio.Root value="a" data-testid="radio-a" />
				<Radio.Root value="b" data-testid="radio-b" />
			</RadioGroup>
		`);

		const radioA = screen.getByTestId('radio-a');
		const radioB = screen.getByTestId('radio-b');

		expect(radioA).not.toHaveAttribute('tabindex', '0');
		expect(radioB).toHaveAttribute('tabindex', '0');
	});

	describe('with native <label>', () => {
		it('associates implicitly', async () => {
			const changeSpy = vi.fn((newValue: unknown) => newValue);
			await render(
				svelte`
					<script lang="ts">let { changeSpy } = $props();</script>
					<RadioGroup onValueChange={changeSpy}>
						<label data-testid="label">
							<Radio.Root value="apple" />
							Apple
						</label>

						<label data-testid="label">
							<Radio.Root value="banana" />
							Banana
						</label>
					</RadioGroup>
				`,
				{ props: { changeSpy } },
			);

			const [label1, label2] = screen.getAllByTestId('label');

			fireEvent.click(label1);
			expect(changeSpy.mock.calls.length).toBe(1);
			expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');

			fireEvent.click(label2);
			expect(changeSpy.mock.calls.length).toBe(2);
			expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
		});

		it('associates explicitly', async () => {
			const changeSpy = vi.fn((newValue: unknown) => newValue);
			await render(
				svelte`
					<script lang="ts">let { changeSpy } = $props();</script>
					<RadioGroup onValueChange={changeSpy}>
						<div>
							<label data-testid="label" for="RadioA">Apple</label>
							<Radio.Root value="apple" id="RadioA" />
						</div>

						<div>
							<label data-testid="label" for="RadioB">Banana</label>
							<Radio.Root value="banana" id="RadioB" />
						</div>
					</RadioGroup>
				`,
				{ props: { changeSpy } },
			);

			const [label1, label2] = screen.getAllByTestId('label');

			fireEvent.click(label1);
			expect(changeSpy.mock.calls.length).toBe(1);
			expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');

			fireEvent.click(label2);
			expect(changeSpy.mock.calls.length).toBe(2);
			expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
		});
	});

	describe('Field', () => {
		it('passes the `name` prop to the radio input', async () => {
			await render(svelte`
				<Field.Root name="test" data-testid="field">
					<RadioGroup name="group">
						<Field.Item>
							<Radio.Root value="a" data-testid="item" />
						</Field.Item>
					</RadioGroup>
				</Field.Root>
			`);

			const radio = screen.getByTestId('item');
			const input = radio.nextElementSibling as HTMLInputElement;

			expect(input).toHaveAttribute('name', 'test');
		});

		describe('[data-focused] without a blur event', () => {
			const Groups = svelte`
				<script lang="ts">
					let { firstMounted = true, firstDisabled = false } = $props();
				</script>
				<Field.Root data-testid="field">
					{#if firstMounted}
						<RadioGroup data-testid="first" disabled={firstDisabled}>
							<Radio.Root value="a" data-testid="first-radio" />
						</RadioGroup>
					{/if}
				</Field.Root>
			`;

			it('is removed when the focused group becomes disabled', async () => {
				const { setProps } = await render(Groups);

				await act(() => {
					screen.getByTestId('first-radio').focus();
				});

				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstDisabled: true });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			it('is removed when the focused group unmounts', async () => {
				const { setProps } = await render(Groups);

				await act(() => {
					screen.getByTestId('first-radio').focus();
				});

				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstMounted: false });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			it('is kept when a previously focused radio unmounts after focus moves to a sibling', async () => {
				const { setProps } = await render(svelte`
					<script lang="ts">
						let { firstMounted = true } = $props();
					</script>
					<Field.Root data-testid="field">
						<RadioGroup>
							{#if firstMounted}
								<Radio.Root value="a" data-testid="first-radio" />
							{/if}
							<Radio.Root value="b" data-testid="second-radio" />
						</RadioGroup>
					</Field.Root>
				`);
				const first = screen.getByTestId('first-radio');
				const second = screen.getByTestId('second-radio');

				await act(() => {
					first.focus();
				});
				await act(() => {
					second.focus();
				});

				expect(second).toHaveFocus();
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstMounted: false });

				expect(second).toHaveFocus();
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			});

			it('is removed when the focused radio unmounts but its group remains', async () => {
				const { setProps } = await render(svelte`
					<script lang="ts">
						let { firstMounted = true } = $props();
					</script>
					<Field.Root data-testid="field">
						<RadioGroup>
							{#if firstMounted}
								<Radio.Root value="a" data-testid="first-radio" />
							{/if}
							<Radio.Root value="b" />
						</RadioGroup>
					</Field.Root>
				`);

				await act(() => {
					screen.getByTestId('first-radio').focus();
				});
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstMounted: false });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			it('is not acquired when focus lands on a disabled radio', async () => {
				await render(svelte`
					<Field.Root data-testid="field">
						<RadioGroup>
							<Radio.Root value="a" disabled data-testid="disabled-radio" />
							<Radio.Root value="b" />
						</RadioGroup>
					</Field.Root>
				`);

				await act(() => {
					screen.getByTestId('disabled-radio').focus();
				});

				expect(screen.getByTestId('disabled-radio')).toHaveFocus();
				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			const FirstDisableable = svelte`
				<script lang="ts">
					let { firstDisabled = false } = $props();
				</script>
				<Field.Root data-testid="field">
					<RadioGroup>
						<Radio.Root value="a" disabled={firstDisabled} data-testid="first-radio" />
						<Radio.Root value="b" data-testid="second-radio" />
					</RadioGroup>
				</Field.Root>
			`;

			it('is not reacquired when a radio disabled while focused is refocused', async () => {
				const { setProps } = await render(FirstDisableable);
				const first = screen.getByTestId('first-radio');

				await act(() => {
					first.focus();
				});
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstDisabled: true });
				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');

				await act(() => {
					first.blur();
				});
				await act(() => {
					first.focus();
				});

				expect(first).toHaveFocus();
				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			it('is reacquired when a radio that kept focus while disabled is re-enabled', async () => {
				const { setProps } = await render(FirstDisableable);
				const first = screen.getByTestId('first-radio');

				await act(() => {
					first.focus();
				});

				await setProps({ firstDisabled: true });
				expect(first).toHaveFocus();
				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');

				await setProps({ firstDisabled: false });
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			});

			it('is not acquired when a radio inherits disabled from Field.Item', async () => {
				await render(svelte`
					<Field.Root data-testid="field">
						<RadioGroup>
							<Field.Item disabled>
								<Radio.Root value="a" data-testid="disabled-radio" />
							</Field.Item>
							<Field.Item>
								<Radio.Root value="b" />
							</Field.Item>
						</RadioGroup>
					</Field.Root>
				`);

				await act(() => {
					screen.getByTestId('disabled-radio').focus();
				});

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			it('is reacquired when an arrow key moves focus from a disabled radio to an enabled sibling', async () => {
				const { setProps, user } = await render(FirstDisableable);
				const first = screen.getByTestId('first-radio');
				const second = screen.getByTestId('second-radio');

				await act(() => {
					first.focus();
				});
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstDisabled: true });
				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');

				await user.keyboard('{ArrowDown}');

				expect(second).toHaveFocus();
				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
			});
		});

		describe('Field.Root', () => {
			it('should receive disabled prop from Field.Root', async () => {
				await render(svelte`
					<Field.Root disabled>
						<RadioGroup>
							<Field.Item>
								<Radio.Root value="a" data-testid="radio" />
							</Field.Item>
						</RadioGroup>
					</Field.Root>
				`);

				const radioGroup = screen.getByRole('radiogroup');
				const radio = screen.getByTestId('radio');

				expect(radioGroup).toHaveAttribute('aria-disabled', 'true');
				expect(radioGroup).toHaveAttribute('data-disabled');
				expect(radio).toHaveAttribute('aria-disabled', 'true');
				expect(radio).toHaveAttribute('data-disabled');
			});

			it('should receive name prop from Field.Root', async () => {
				await render(svelte`
					<Field.Root name="field-radio">
						<RadioGroup value="a">
							<Field.Item>
								<Radio.Root value="a" data-testid="radio" />
							</Field.Item>
						</RadioGroup>
					</Field.Root>
				`);

				const radio = screen.getByTestId('radio');
				const input = radio.nextElementSibling as HTMLInputElement;

				expect(input).toHaveAttribute('name', 'field-radio');
			});

			it('revalidates when the controlled value changes externally', async () => {
				const validateSpy = vi.fn((value: unknown) => ((value as string) === 'b' ? 'error' : null));

				await render(
					svelte`
						<script lang="ts">
							let { validateSpy } = $props();
							let value = $state('a');
						</script>
						<Field.Root validationMode="onChange" validate={validateSpy} name="choices">
							<RadioGroup {value} onValueChange={(nextValue: unknown) => (value = nextValue as string)}>
								<Field.Item>
									<Radio.Root value="a" data-testid="radio" />
								</Field.Item>
								<Field.Item>
									<Radio.Root value="b" data-testid="radio" />
								</Field.Item>
							</RadioGroup>
						</Field.Root>
						<button type="button" onclick={() => (value = 'b')}>Select externally</button>
					`,
					{ props: { validateSpy } },
				);

				const radioGroup = screen.getByRole('radiogroup');
				const toggle = screen.getByText('Select externally');

				expect(radioGroup).not.toHaveAttribute('aria-invalid');
				const initialCallCount = validateSpy.mock.calls.length;

				fireEvent.click(toggle);

				expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
				expect(validateSpy.mock.lastCall?.[0]).toBe('b');
				expect(radioGroup).toHaveAttribute('aria-invalid', 'true');
			});
		});

		describe('Field.Label', () => {
			it('associates implicitly', async () => {
				const changeSpy = vi.fn((newValue: unknown) => newValue);
				await render(
					svelte`
						<script lang="ts">let { changeSpy } = $props();</script>
						<Field.Root name="options">
							<RadioGroup onValueChange={changeSpy}>
								<Field.Item>
									<Field.Label data-testid="label">
										<Radio.Root value="apple" />
										Apple
									</Field.Label>
								</Field.Item>
								<Field.Item>
									<Field.Label data-testid="label">
										<Radio.Root value="banana" />
										Banana
									</Field.Label>
								</Field.Item>
							</RadioGroup>
						</Field.Root>
					`,
					{ props: { changeSpy } },
				);

				const labels = screen.getAllByTestId('label');
				expect(labels.length).toBe(2);
				labels.forEach((label) => {
					expect(label).toHaveAttribute('for');
				});

				fireEvent.click(screen.getByText('Apple'));
				expect(changeSpy.mock.calls.length).toBe(1);
				expect(changeSpy.mock.results.at(-1)?.value).toBe('apple');
			});

			it('associates explicitly', async () => {
				const changeSpy = vi.fn((newValue: unknown) => newValue);
				await render(
					svelte`
						<script lang="ts">let { changeSpy } = $props();</script>
						<Field.Root name="options">
							<RadioGroup onValueChange={changeSpy}>
								<Field.Item>
									<Radio.Root value="apple" />
									<Field.Label data-testid="label">Apple</Field.Label>
									<Field.Description data-testid="description">
										An apple is the round, edible fruit of an apple tree
									</Field.Description>
								</Field.Item>
								<Field.Item>
									<Radio.Root value="banana" />
									<Field.Label data-testid="label">Banana</Field.Label>
									<Field.Description data-testid="description">
										A banana is an elongated, edible fruit
									</Field.Description>
								</Field.Item>
							</RadioGroup>
						</Field.Root>
					`,
					{ props: { changeSpy } },
				);

				const radios = screen.getAllByRole('radio');
				const labels = screen.getAllByTestId('label');
				const descriptions = screen.getAllByTestId('description');
				const inputs = document.querySelectorAll('input[type="radio"]');

				radios.forEach((radio, index) => {
					const label = labels[index];
					const description = descriptions[index];
					const input = inputs[index];

					expect(label.getAttribute('for')).not.toBe(null);
					expect(label.getAttribute('for')).toBe(input?.getAttribute('id'));
					expect(description.getAttribute('id')).not.toBe(null);
					expect(description.getAttribute('id')).toBe(radio.getAttribute('aria-describedby'));
				});

				fireEvent.click(screen.getByText('Banana'));
				expect(changeSpy.mock.results.at(-1)?.value).toBe('banana');
			});
		});

		describe('Field.Description', () => {
			it('links the group and individual radios', async () => {
				await render(svelte`
					<Field.Root name="apple">
						<RadioGroup defaultValue={[]} aria-describedby="external-description">
							<Field.Description data-testid="group-description">Group description</Field.Description>
							<Field.Item>
								<Field.Label>
									<Radio.Root value="fuji-apple" aria-describedby="radio-description" />
									Fuji
								</Field.Label>
							</Field.Item>
						</RadioGroup>
					</Field.Root>
				`);

				const groupDescription = screen.getByTestId('group-description');
				const groupDescriptionId = groupDescription.getAttribute('id');
				expect(groupDescriptionId).not.toBe(null);
				expect(screen.getByRole('radiogroup').getAttribute('aria-describedby')).toContain(
					groupDescriptionId,
				);
				expect(screen.getByRole('radio').getAttribute('aria-describedby')).toContain(
					groupDescriptionId,
				);
				expect(screen.getByRole('radio')).toHaveAttribute(
					'aria-describedby',
					`radio-description ${groupDescriptionId}`,
				);
				expect(screen.getByRole('radiogroup')).toHaveAttribute(
					'aria-describedby',
					`external-description ${groupDescriptionId}`,
				);
			});
		});

		describe('prop: validationMode', () => {
			it('onSubmit', async () => {
				const { user } = await render(svelte`
					<Form>
						<Field.Root
							validate={(val: unknown) => {
								if (val === 'a') {
									return 'custom error a';
								}

								if (val === 'c') {
									return 'custom error c';
								}
								return null;
							}}
						>
							<RadioGroup>
								<Radio.Root value="a" data-testid="item" />
								<Radio.Root value="b" data-testid="item" />
								<Radio.Root value="c" data-testid="item" />
							</RadioGroup>
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`);

				const radioGroup = screen.getByRole('radiogroup');
				const [radioA, radioB, radioC] = screen.getAllByTestId('item');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');

				await user.click(radioA);
				expect(radioA).toHaveAttribute('data-checked', '');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');

				await user.click(radioC);
				expect(radioC).toHaveAttribute('data-checked', '');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');

				await user.click(screen.getByText('submit'));
				expect(radioGroup).toHaveAttribute('aria-invalid');

				await user.click(radioB);
				expect(radioB).toHaveAttribute('data-checked', '');
				expect(radioGroup).not.toHaveAttribute('aria-invalid');
			});

			it('onBlur validates only when focus leaves the group', async () => {
				const validate = vi.fn((value: unknown) => (value === 'a' ? 'error' : null));

				await render(
					svelte`
						<script lang="ts">let { validate } = $props();</script>
						<Field.Root validationMode="onBlur" {validate}>
							<RadioGroup defaultValue="a">
								<Radio.Root value="a" data-testid="radio-a" />
								<Radio.Root value="b" data-testid="radio-b" />
							</RadioGroup>
						</Field.Root>
						<button type="button">Outside</button>
					`,
					{ props: { validate } },
				);

				const group = screen.getByRole('radiogroup');
				const radioA = screen.getByTestId('radio-a');
				const radioB = screen.getByTestId('radio-b');

				// React's \`onBlur\` listens to \`focusout\`, which is what the group handles here.
				fireEvent.focus(radioA);
				fireEvent.focusOut(group, { relatedTarget: radioB });

				expect(validate).not.toHaveBeenCalled();

				fireEvent.focusOut(group, { relatedTarget: screen.getByText('Outside') });

				expect(validate).toHaveBeenCalledTimes(1);
				expect(validate.mock.calls[0][0]).toBe('a');
				expect(group).toHaveAttribute('aria-invalid', 'true');
			});
		});
	});

	describe('Fieldset', () => {
		it('keeps inputRef available after an ancestor fieldset is enabled', async () => {
			const groupInputRef: { current: HTMLInputElement | null } = { current: null };

			await render(
				svelte`
					<script lang="ts">
						let { refs } = $props();
						let disabled = $state(true);
					</script>
					<fieldset {disabled}>
						<RadioGroup bind:inputRef={() => refs.current, (v) => (refs.current = v)}>
							<Radio.Root value="a" data-testid="radio-a" />
						</RadioGroup>
					</fieldset>
					<button type="button" onclick={() => (disabled = false)}>Enable</button>
				`,
				{ props: { refs: groupInputRef } },
			);

			const input = screen.getByTestId('radio-a').nextElementSibling as HTMLInputElement;

			fireEvent.click(screen.getByText('Enable'));

			expect(groupInputRef.current).toBe(input);
		});

		it('labels the radio group from the fieldset legend', async () => {
			await render(svelte`
				<Field.Root name="test">
					<Fieldset.Root>
						{#snippet render(props: Record<string, unknown>)}
							<RadioGroup {...props} />
						{/snippet}
						<Fieldset.Legend>Legend</Fieldset.Legend>
						<Field.Item>
							<Radio.Root value="a" />
						</Field.Item>
					</Fieldset.Root>
				</Field.Root>
			`);

			const legend = screen.getByText('Legend');
			const radioGroup = screen.getByRole('radiogroup');

			expect(radioGroup.getAttribute('aria-labelledby')).toBe(legend.getAttribute('id'));
		});

		it('updates label precedence without retaining replaced or unmounted IDs', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let explicit = $state(true);
					let fieldLabel = $state<'field-label-a' | 'field-label-b'>('field-label-a');
					let showFieldLabel = $state(true);
					let legend = $state<'legend-a' | 'legend-b'>('legend-a');
					let showLegend = $state(true);

					const explicitLabelProps = $derived(explicit ? { 'aria-labelledby': 'explicit-label' } : {});
				</script>
				<span id="explicit-label">Explicit label</span>
				<Field.Root name="choice">
					{#if showFieldLabel}
						{#key fieldLabel}
							<Field.Label id={fieldLabel} render="span" nativeLabel={false}>Field label</Field.Label>
						{/key}
					{/if}
					<Fieldset.Root>
						{#if showLegend}
							{#key legend}
								<Fieldset.Legend id={legend}>Legend</Fieldset.Legend>
							{/key}
						{/if}
						<RadioGroup {...explicitLabelProps}>
							<Radio.Root value="a" />
						</RadioGroup>
					</Fieldset.Root>
				</Field.Root>
				<button type="button" onclick={() => (explicit = false)}>remove explicit</button>
				<button
					type="button"
					onclick={() => {
						fieldLabel = 'field-label-b';
						showFieldLabel = true;
					}}
				>
					mount field replacement
				</button>
				<button type="button" onclick={() => (showFieldLabel = false)}>remove field label</button>
				<button
					type="button"
					onclick={() => {
						legend = 'legend-b';
						showLegend = true;
					}}
				>
					mount legend replacement
				</button>
				<button type="button" onclick={() => (showLegend = false)}>remove legend</button>
			`);
			const radioGroup = screen.getByRole('radiogroup');

			expect(radioGroup).toHaveAttribute('aria-labelledby', 'explicit-label');

			await user.click(screen.getByRole('button', { name: 'remove explicit' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'field-label-a');

			await user.click(screen.getByRole('button', { name: 'remove field label' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-a');

			await user.click(screen.getByRole('button', { name: 'mount field replacement' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'field-label-b');

			await user.click(screen.getByRole('button', { name: 'remove field label' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-a');

			await user.click(screen.getByRole('button', { name: 'remove legend' }));
			expect(radioGroup).not.toHaveAttribute('aria-labelledby');

			await user.click(screen.getByRole('button', { name: 'mount legend replacement' }));
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'legend-b');

			await user.click(screen.getByRole('button', { name: 'remove legend' }));
			expect(radioGroup).not.toHaveAttribute('aria-labelledby');
		});
	});

	describe('Form', () => {
		const { render: renderFakeTimers, clock } = createRenderer({
			clockOptions: {
				shouldAdvanceTime: true,
			},
		});

		clock.withFakeTimers();

		it.skipIf(isJSDOM)('submits to an external form when `form` is provided', async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				const formData = new FormData(event.currentTarget as HTMLFormElement);
				return formData.get('group');
			});

			await render(
				svelte`
					<script lang="ts">let { submitSpy } = $props();</script>
					<form id="external-form" onsubmit={submitSpy}>
						<button type="submit">Submit</button>
					</form>
					<RadioGroup name="group" form="external-form" defaultValue="b">
						<Radio.Root value="a" />
						<Radio.Root value="b" />
					</RadioGroup>
				`,
				{ props: { submitSpy } },
			);

			fireEvent.click(screen.getByRole('button'));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe('b');
		});

		it('triggers native HTML validation on submit', async () => {
			const { user } = await renderFakeTimers(svelte`
				<Form>
					<Field.Root name="test" data-testid="field">
						<RadioGroup name="group" required>
							<Field.Item>
								<Radio.Root value="a" data-testid="item" />
							</Field.Item>
						</RadioGroup>
						<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			const submit = screen.getByText('Submit');

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(submit);

			const error = screen.getByTestId('error');
			expect(error).toHaveTextContent('required');
		});

		it('submits null to onFormSubmit when no radio is selected', async () => {
			const handleSubmit = vi.fn();

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="test">
							<RadioGroup name="group">
								<Radio.Root value="a" data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.calls.length).toBe(1);
			expect(handleSubmit.mock.calls[0][0]).toEqual({ test: null });
		});

		it('unblocks submission after every radio in the group unmounts', async () => {
			const handleSubmit = vi.fn();

			const { user } = await renderFakeTimers(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let mounted = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="choice">
							<RadioGroup required>
								{#if mounted}
									<Radio.Root value="a" />
								{/if}
							</RadioGroup>
						</Field.Root>
						<button type="button" onclick={() => (mounted = false)}>Remove</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			await user.click(screen.getByText('Submit'));
			expect(handleSubmit).not.toHaveBeenCalled();

			await user.click(screen.getByText('Remove'));
			await user.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ choice: null });
		});

		it('runs the custom validator after every radio in the group unmounts', async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn(() => 'always invalid');

			const { user } = await renderFakeTimers(
				svelte`
					<script lang="ts">
						let { handleSubmit, validate } = $props();
						let mounted = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="choice" {validate}>
							<RadioGroup>
								{#if mounted}
									<Radio.Root value="a" />
								{/if}
							</RadioGroup>
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="button" onclick={() => (mounted = false)}>Remove</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, validate } },
			);

			await user.click(screen.getByText('Remove'));
			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('error')).toHaveTextContent('always invalid');
		});

		it('excludes a disabled selected radio from onFormSubmit to match native form data', async () => {
			const handleSubmit = vi.fn();

			await renderFakeTimers(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let disabled = $state(false);
					</script>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<Field.Root name="test">
							<RadioGroup name="group" defaultValue="a">
								<Radio.Root value="a" {disabled} data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
						</Field.Root>
						<button type="button" onclick={() => (disabled = true)}>Disable</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('Disable'));

			const form = screen.getByTestId('form') as HTMLFormElement;
			expect(new FormData(form).get('test')).toBe(null);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.calls[0][0]).toEqual({ test: null });
		});

		it('includes a selected radio again when it is re-enabled before form submission', async () => {
			const handleSubmit = vi.fn();

			await renderFakeTimers(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let disabled = $state(false);
					</script>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<Field.Root name="test">
							<RadioGroup name="group" defaultValue="a">
								<Radio.Root value="a" {disabled} data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
						</Field.Root>
						<button type="button" onclick={() => (disabled = !disabled)}>Toggle disabled</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			const form = screen.getByTestId('form') as HTMLFormElement;

			fireEvent.click(screen.getByText('Toggle disabled'));
			expect(new FormData(form).get('test')).toBe(null);

			fireEvent.click(screen.getByText('Toggle disabled'));
			expect(new FormData(form).get('test')).toBe('a');

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.calls[0][0]).toEqual({ test: 'a' });
		});

		it('excludes an initially disabled selected radio from onFormSubmit to match native form data', async () => {
			const handleSubmit = vi.fn();

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<Field.Root name="test">
							<RadioGroup name="group" defaultValue="a">
								<Radio.Root value="a" disabled data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			const form = screen.getByTestId('form') as HTMLFormElement;
			expect(new FormData(form).get('test')).toBe(null);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.calls[0][0]).toEqual({ test: null });
		});

		it.skipIf(isJSDOM)(
			'projects an enabled selected radio, matching native form data',
			async () => {
				const handleSubmit = vi.fn();

				await renderFakeTimers(
					svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<Field.Root name="choice">
							<RadioGroup defaultValue="a">
								<Radio.Root value="a" data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
					{ props: { handleSubmit } },
				);

				const form = screen.getByTestId('form') as HTMLFormElement;
				expect(new FormData(form).getAll('choice')).toEqual(['a']);

				fireEvent.click(screen.getByText('Submit'));

				expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: 'a' });
			},
		);

		it.skipIf(isJSDOM)(
			'excludes a radio disabled through an ancestor <fieldset disabled> to match native form data',
			async () => {
				const handleSubmit = vi.fn();

				await renderFakeTimers(
					svelte`
						<script lang="ts">let { handleSubmit } = $props();</script>
						<Form onFormSubmit={handleSubmit} data-testid="form">
							<fieldset disabled>
								<Field.Root name="choice">
									<RadioGroup defaultValue="a">
										<Radio.Root value="a" data-testid="item-a" />
										<Radio.Root value="b" data-testid="item-b" />
									</RadioGroup>
								</Field.Root>
							</fieldset>
							<button type="submit">Submit</button>
						</Form>
					`,
					{ props: { handleSubmit } },
				);

				const form = screen.getByTestId('form') as HTMLFormElement;
				// Native submission omits controls disabled by an ancestor fieldset, even though
				// their \`disabled\` property is \`false\`.
				expect(new FormData(form).getAll('choice')).toEqual([]);

				fireEvent.click(screen.getByText('Submit'));

				expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: null });
			},
		);

		it.skipIf(isJSDOM)(
			'includes a selected radio after its ancestor fieldset is enabled',
			async () => {
				const handleSubmit = vi.fn();

				await renderFakeTimers(
					svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let disabled = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<fieldset {disabled}>
							<Field.Root name="choice">
								<RadioGroup defaultValue="a">
									<Radio.Root value="a" />
									<Radio.Root value="b" />
								</RadioGroup>
							</Field.Root>
						</fieldset>
						<button type="button" onclick={() => (disabled = false)}>Enable</button>
						<button type="submit">Submit</button>
					</Form>
				`,
					{ props: { handleSubmit } },
				);

				const form = screen.getByTestId('form') as HTMLFormElement;
				expect(new FormData(form).getAll('choice')).toEqual([]);

				fireEvent.click(screen.getByText('Enable'));
				expect(new FormData(form).getAll('choice')).toEqual(['a']);

				fireEvent.click(screen.getByText('Submit'));
				expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: 'a' });
			},
		);

		it.skipIf(isJSDOM)('omits a radio associated to another form via the `form` prop', async () => {
			const handleSubmit = vi.fn();

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<form id="external-form"></form>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<Field.Root name="choice">
							<RadioGroup form="external-form" defaultValue="a">
								<Radio.Root value="a" data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			const form = screen.getByTestId('form') as HTMLFormElement;
			// The radio is associated to #external-form, so this form excludes it natively.
			expect(new FormData(form).getAll('choice')).toEqual([]);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: null });
		});

		it.skipIf(isJSDOM)(
			'includes a context-portaled radio without native form association in onFormSubmit',
			async () => {
				const handleSubmit = vi.fn();
				const portalContainer = document.createElement('div');
				document.body.append(portalContainer);

				await renderFakeTimers(
					svelte`
						<script lang="ts">
							import TestPortal from '../../utils/TestPortal.svelte';
							let { handleSubmit, portalContainer } = $props();
						</script>
						<Form onFormSubmit={handleSubmit} data-testid="form">
							<Field.Root name="choice">
								<RadioGroup defaultValue="a">
									<TestPortal container={portalContainer}>
										<Radio.Root value="a" />
									</TestPortal>
								</RadioGroup>
							</Field.Root>
							<button type="submit">Submit</button>
						</Form>
					`,
					{ props: { handleSubmit, portalContainer } },
				);

				const form = screen.getByTestId('form') as HTMLFormElement;
				// Native submission omits the portaled radio since it has no DOM form association.
				expect(new FormData(form).getAll('choice')).toEqual([]);

				fireEvent.click(screen.getByText('Submit'));

				// Field registration is context-driven, so the portaled radio still projects its value
				// into \`onFormSubmit\`, like other field controls.
				expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: 'a' });
				portalContainer.remove();
			},
		);

		it('includes a group fully portaled outside the form element in onFormSubmit', async () => {
			const handleSubmit = vi.fn();
			const portalContainer = document.createElement('div');
			document.body.append(portalContainer);

			await renderFakeTimers(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { handleSubmit, portalContainer } = $props();
					</script>
					<Form onFormSubmit={handleSubmit}>
						<TestPortal container={portalContainer}>
							<Field.Root name="choice">
								<RadioGroup defaultValue="a">
									<Radio.Root value="a" />
									<Radio.Root value="b" />
								</RadioGroup>
							</Field.Root>
						</TestPortal>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, portalContainer } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: 'a' });
			portalContainer.remove();
		});

		it.skipIf(isJSDOM)(
			'submits null when the selected radio in a required group is disabled, matching native validity',
			async () => {
				const handleSubmit = vi.fn();

				await renderFakeTimers(
					svelte`
						<script lang="ts">let { handleSubmit } = $props();</script>
						<Form onFormSubmit={handleSubmit} data-testid="form">
							<Field.Root name="choice">
								<RadioGroup required defaultValue="a">
									<Radio.Root value="a" disabled data-testid="item-a" />
									<Radio.Root value="b" data-testid="item-b" />
								</RadioGroup>
								<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
							</Field.Root>
							<button type="submit">Submit</button>
						</Form>
					`,
					{ props: { handleSubmit } },
				);

				const form = screen.getByTestId('form') as HTMLFormElement;
				expect(new FormData(form).getAll('choice')).toEqual([]);

				fireEvent.click(screen.getByText('Submit'));

				// Natively, a disabled checked radio still satisfies its radio group's \`valueMissing\`
				// constraint even though its value is not submitted.
				expect(screen.queryByTestId('error')).toBe(null);
				expect(handleSubmit.mock.calls[0][0]).toEqual({ choice: null });
			},
		);

		it('clears required validation when a value is selected', async () => {
			const { user } = await renderFakeTimers(svelte`
				<Form>
					<Field.Root name="test" data-testid="field">
						<RadioGroup name="group" required data-testid="group">
							<Radio.Root value="a" data-testid="item-a" />
							<Radio.Root value="b" data-testid="item-b" />
						</RadioGroup>
						<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			expect(screen.queryByTestId('error')).toBe(null);

			const group = screen.getByTestId('group');
			const radioA = screen.getByTestId('item-a');
			const radioB = screen.getByTestId('item-b');

			await user.click(screen.getByText('Submit'));

			expect(screen.getByTestId('error')).toHaveTextContent('required');
			expect(group).toHaveAttribute('aria-invalid', 'true');
			expect(radioA).toHaveAttribute('aria-invalid', 'true');
			expect(radioB).toHaveAttribute('aria-invalid', 'true');

			await user.click(radioB);

			expect(screen.queryByTestId('error')).toBe(null);
			expect(group).not.toHaveAttribute('aria-invalid', 'true');
			expect(radioA).not.toHaveAttribute('aria-invalid', 'true');
			expect(radioB).not.toHaveAttribute('aria-invalid', 'true');
		});

		it('validates when inputRef is a function', async () => {
			const inputRefSpy = vi.fn((_input: HTMLInputElement | null | undefined) => {});
			const { user } = await renderFakeTimers(
				svelte`
					<script lang="ts">let { inputRefSpy } = $props();</script>
					<Form>
						<Field.Root name="test">
							<RadioGroup name="group" required bind:inputRef={() => undefined, inputRefSpy}>
								<Radio.Root value="a" data-testid="item-a" />
								<Radio.Root value="b" data-testid="item-b" />
							</RadioGroup>
							<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { inputRefSpy } },
			);

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(screen.getByText('Submit'));

			expect(inputRefSpy.mock.calls.length > 0).toBe(true);
			expect(screen.getByTestId('error')).toHaveTextContent('required');
		});

		it('focuses the first enabled radio when all radios start disabled', async () => {
			const { user } = await renderFakeTimers(svelte`
				<script lang="ts">
					let disabled = $state(true);
				</script>
				<Form>
					<Field.Root name="test">
						<RadioGroup name="group" required>
							<Radio.Root value="a" {disabled} data-testid="item-a" />
							<Radio.Root value="b" {disabled} data-testid="item-b" />
						</RadioGroup>
					</Field.Root>
					<button type="button" onclick={() => (disabled = false)}>Enable</button>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Enable'));

			const radioA = screen.getByTestId('item-a');

			await user.click(screen.getByText('Submit'));

			expect(document.activeElement).toBe(radioA);
		});

		it.skipIf(isJSDOM)(
			'validates and focuses the first radio after its ancestor fieldset is enabled',
			async () => {
				const { user } = await renderFakeTimers(svelte`
					<script lang="ts">
						let disabled = $state(true);
					</script>
					<Form>
						<fieldset {disabled}>
							<Field.Root name="test">
								<RadioGroup required>
									<Radio.Root value="a" data-testid="item-a" />
									<Radio.Root value="b" />
								</RadioGroup>
								<Field.Error match="valueMissing">required</Field.Error>
							</Field.Root>
						</fieldset>
						<button type="button" onclick={() => (disabled = false)}>Enable</button>
						<button type="submit">Submit</button>
					</Form>
				`);

				await user.click(screen.getByText('Enable'));
				await user.click(screen.getByText('Submit'));

				expect(screen.getByText('required')).toBeVisible();
				expect(screen.getByTestId('item-a')).toHaveFocus();
			},
		);

		it('clears external errors on change', async () => {
			await renderFakeTimers(svelte`
				<Form errors={{ test: 'test' }}>
					<Field.Root name="test" data-testid="field">
						<RadioGroup data-testid="radio-group">
							<Field.Item>
								<Radio.Root value="a" data-testid="item-a" />
							</Field.Item>
							<Field.Item>
								<Radio.Root value="b" data-testid="item-b" />
							</Field.Item>
						</RadioGroup>
						<Field.Error data-testid="error" />
					</Field.Root>
				</Form>
			`);

			const itemA = screen.getByTestId('item-a');
			const radioGroup = screen.getByTestId('radio-group');

			expect(screen.queryByTestId('error')).toHaveTextContent('test');

			fireEvent.click(itemA);

			expect(screen.queryByTestId('error')).toBe(null);
			expect(radioGroup).not.toHaveAttribute('aria-invalid', 'true');
		});

		it('appends the id attribute of the error to aria-describedby of individual radios', async () => {
			const { user } = await renderFakeTimers(svelte`
				<Form>
					<Field.Root name="test" data-testid="field">
						<RadioGroup name="group" required>
							<Field.Item>
								<Radio.Root value="a" />
								<Field.Description>description</Field.Description>
							</Field.Item>
						</RadioGroup>
						<Field.Error match="valueMissing" data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(screen.getByText('Submit'));

			const error = screen.getByTestId('error');
			const radio = screen.getByRole('radio');
			const description = screen.getByText('description');
			expect(radio.getAttribute('aria-describedby')).toContain(error.getAttribute('id'));
			expect(radio.getAttribute('aria-describedby')).toContain(description.getAttribute('id'));
		});
	});
});
