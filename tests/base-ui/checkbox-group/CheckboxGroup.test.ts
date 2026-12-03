// Ported from mui/base-ui packages/react/src/checkbox-group/CheckboxGroup.test.tsx @ v1.9.0
// React's `onSubmit` is the DOM `onsubmit` prop here. Svelte has no Strict Mode, so tests that wrap
// in `<React.StrictMode>` render their content directly.
import { expect, vi, describe, it } from 'vitest';
import { CheckboxGroup, type CheckboxGroupChangeEventDetails } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<CheckboxGroup />', () => {
	const { render } = createRenderer();

	describeConformance(CheckboxGroup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
	}));

	describe('prop: id', () => {
		it('is forwarded to the root element', async () => {
			await render(svelte`<CheckboxGroup id="group-id" />`);

			expect(screen.getByRole('group')).toHaveAttribute('id', 'group-id');
		});
	});

	describe('prop: value', () => {
		it('should control the value', async () => {
			await render(svelte`
				<script lang="ts">
					let value = $state(['red']);
				</script>
				<CheckboxGroup {value} onValueChange={(next: string[]) => (value = next)}>
					<Checkbox.Root name="red" data-testid="red" />
					<Checkbox.Root name="green" data-testid="green" />
					<Checkbox.Root name="blue" data-testid="blue" />
				</CheckboxGroup>
			`);

			const red = screen.getByTestId('red');
			const green = screen.getByTestId('green');
			const blue = screen.getByTestId('blue');

			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'false');
			expect(blue).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(green);

			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'true');
			expect(blue).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(blue);

			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'true');
			expect(blue).toHaveAttribute('aria-checked', 'true');

			fireEvent.click(green);

			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'false');
			expect(blue).toHaveAttribute('aria-checked', 'true');
		});

		it('supports an empty string item value', async () => {
			await render(svelte`
				<script lang="ts">
					let value = $state(['']);
				</script>
				<CheckboxGroup {value} onValueChange={(next: string[]) => (value = next)}>
					<Checkbox.Root value="" data-testid="empty" />
					<Checkbox.Root value="other" data-testid="other" />
				</CheckboxGroup>
			`);

			const empty = screen.getByTestId('empty');
			const other = screen.getByTestId('other');

			expect(empty).toHaveAttribute('aria-checked', 'true');
			expect(other).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(empty);

			expect(empty).toHaveAttribute('aria-checked', 'false');
		});

		it('treats a controlled value that becomes undefined as an empty array', async () => {
			const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

			try {
				await render(svelte`
					<script lang="ts">
						let value = $state<string[] | undefined>(['red']);
					</script>
					<CheckboxGroup {value}>
						<Checkbox.Root value="red" data-testid="red" />
					</CheckboxGroup>
					<button type="button" onclick={() => (value = undefined)}>Clear</button>
				`);

				expect(screen.getByTestId('red')).toHaveAttribute('aria-checked', 'true');

				fireEvent.click(screen.getByText('Clear'));

				expect(screen.getByTestId('red')).toHaveAttribute('aria-checked', 'false');
			} finally {
				consoleError.mockRestore();
			}
		});
	});

	describe('prop: onValueChange', () => {
		it('should be called when the value changes', async () => {
			const handleValueChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleValueChange } = $props();
						let value = $state<string[]>([]);
					</script>
					<CheckboxGroup
						{value}
						onValueChange={(next: string[]) => {
							value = next;
							handleValueChange(next);
						}}
					>
						<Checkbox.Root name="red" data-testid="red" />
						<Checkbox.Root name="green" data-testid="green" />
						<Checkbox.Root name="blue" data-testid="blue" />
					</CheckboxGroup>
				`,
				{ props: { handleValueChange } },
			);

			const red = screen.getByTestId('red');
			const green = screen.getByTestId('green');
			const blue = screen.getByTestId('blue');

			fireEvent.click(red);

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(['red']);

			fireEvent.click(green);

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[1][0]).toEqual(['red', 'green']);

			fireEvent.click(blue);

			expect(handleValueChange.mock.calls.length).toBe(3);
			expect(handleValueChange.mock.calls[2][0]).toEqual(['red', 'green', 'blue']);
		});

		it('should treat an omitted defaultValue as an empty array', async () => {
			const handleValueChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleValueChange } = $props();</script>
					<CheckboxGroup onValueChange={handleValueChange}>
						<Checkbox.Root name="red" data-testid="red" />
						<Checkbox.Root name="green" data-testid="green" />
						<Checkbox.Root name="blue" data-testid="blue" />
					</CheckboxGroup>
				`,
				{ props: { handleValueChange } },
			);

			const red = screen.getByTestId('red');
			const green = screen.getByTestId('green');

			fireEvent.click(red);

			expect(handleValueChange.mock.calls[0][0]).toEqual(['red']);

			fireEvent.click(green);

			expect(handleValueChange.mock.calls[1][0]).toEqual(['red', 'green']);

			fireEvent.click(red);

			expect(handleValueChange.mock.calls[2][0]).toEqual(['green']);
		});

		it('does not update the group when onValueChange cancels the event', async () => {
			const handleValueChange = vi.fn(
				(_: string[], eventDetails: CheckboxGroupChangeEventDetails) => {
					eventDetails.cancel();
				},
			);

			await render(
				svelte`
					<script lang="ts">let { handleValueChange } = $props();</script>
					<CheckboxGroup onValueChange={handleValueChange}>
						<Checkbox.Root value="red" data-testid="red" />
						<Checkbox.Root value="green" data-testid="green" />
					</CheckboxGroup>
				`,
				{ props: { handleValueChange } },
			);

			const red = screen.getByTestId('red');
			const green = screen.getByTestId('green');

			fireEvent.click(red);

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0][0]).toEqual(['red']);
			expect(red).toHaveAttribute('aria-checked', 'false');
			expect(green).toHaveAttribute('aria-checked', 'false');
		});
	});

	it('leaves a bound `checked` alone when onValueChange cancels the event', async () => {
		await render(svelte`
			<script lang="ts">
				let checked = $state(false);
			</script>
			<CheckboxGroup onValueChange={(_value, details) => details.cancel()}>
				<Checkbox.Root value="red" data-testid="red" bind:checked />
			</CheckboxGroup>
			<output data-testid="bound">{String(checked)}</output>
		`);

		fireEvent.click(screen.getByTestId('red'));

		expect(screen.getByTestId('bound')).toHaveTextContent('false');
	});

	describe('prop: defaultValue', () => {
		it('treats null as an empty array', async () => {
			// Simulates a JavaScript consumer passing an unsupported value.
			await render(svelte`<CheckboxGroup defaultValue={null as unknown as string[]} />`);

			expect(screen.getByRole('group')).toBeInTheDocument();
		});

		it('should set the initial value', async () => {
			await render(svelte`
				<CheckboxGroup defaultValue={['red']}>
					<Checkbox.Root name="red" data-testid="red" />
					<Checkbox.Root name="green" data-testid="green" />
					<Checkbox.Root name="blue" data-testid="blue" />
				</CheckboxGroup>
			`);

			const red = screen.getByTestId('red');
			const green = screen.getByTestId('green');
			const blue = screen.getByTestId('blue');

			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'false');
			expect(blue).toHaveAttribute('aria-checked', 'false');

			fireEvent.click(green);

			expect(red).toHaveAttribute('aria-checked', 'true');
			expect(green).toHaveAttribute('aria-checked', 'true');
			expect(blue).toHaveAttribute('aria-checked', 'false');
		});

		it('keeps omitted defaults isolated between groups in Strict Mode', async () => {
			const { user } = await render(svelte`
				<CheckboxGroup allValues={['a-1', 'a-2']}>
					<Checkbox.Root parent data-testid="a-parent" />
					<Checkbox.Root value="a-1" data-testid="a-1" />
					<Checkbox.Root value="a-2" data-testid="a-2" />
				</CheckboxGroup>
				<CheckboxGroup allValues={['b-1', 'b-2']}>
					<Checkbox.Root parent data-testid="b-parent" />
					<Checkbox.Root value="b-1" data-testid="b-1" />
					<Checkbox.Root value="b-2" data-testid="b-2" />
				</CheckboxGroup>
			`);

			const aParent = screen.getByTestId('a-parent');
			const a1 = screen.getByTestId('a-1');
			const a2 = screen.getByTestId('a-2');
			const bParent = screen.getByTestId('b-parent');
			const b1 = screen.getByTestId('b-1');
			const b2 = screen.getByTestId('b-2');

			await user.click(a1);
			expect(aParent).toHaveAttribute('aria-checked', 'mixed');
			expect(bParent).toHaveAttribute('aria-checked', 'false');
			expect(b1).toHaveAttribute('aria-checked', 'false');
			expect(b2).toHaveAttribute('aria-checked', 'false');

			await user.click(bParent);
			expect(b1).toHaveAttribute('aria-checked', 'true');
			expect(b2).toHaveAttribute('aria-checked', 'true');
			expect(a1).toHaveAttribute('aria-checked', 'true');
			expect(a2).toHaveAttribute('aria-checked', 'false');

			await user.click(aParent);
			expect(a1).toHaveAttribute('aria-checked', 'true');
			expect(a2).toHaveAttribute('aria-checked', 'true');
			expect(bParent).toHaveAttribute('aria-checked', 'true');

			await user.click(b1);
			expect(bParent).toHaveAttribute('aria-checked', 'mixed');
			expect(aParent).toHaveAttribute('aria-checked', 'true');
		});
	});

	describe('prop: disabled', () => {
		it('disables all checkboxes when `true`', async () => {
			await render(svelte`
				<CheckboxGroup disabled>
					<Checkbox.Root name="red" data-testid="red" />
					<Checkbox.Root name="green" data-testid="green" />
					<Checkbox.Root name="blue" data-testid="blue" />
				</CheckboxGroup>
			`);

			expect(screen.getByTestId('red')).toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByTestId('green')).toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByTestId('blue')).toHaveAttribute('aria-disabled', 'true');
		});

		it('does not disable all checkboxes when `false`', async () => {
			await render(svelte`
				<CheckboxGroup disabled={false}>
					<Checkbox.Root name="red" data-testid="red" />
					<Checkbox.Root name="green" data-testid="green" />
					<Checkbox.Root name="blue" data-testid="blue" />
				</CheckboxGroup>
			`);

			expect(screen.getByTestId('red')).not.toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByTestId('green')).not.toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByTestId('blue')).not.toHaveAttribute('aria-disabled', 'true');
		});

		it('takes precedence over individual checkboxes', async () => {
			await render(svelte`
				<CheckboxGroup disabled>
					<Checkbox.Root name="red" data-testid="red" disabled={false} />
					<Checkbox.Root name="green" data-testid="green" />
					<Checkbox.Root name="blue" data-testid="blue" />
				</CheckboxGroup>
			`);

			expect(screen.getByTestId('red')).toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByTestId('green')).toHaveAttribute('aria-disabled', 'true');
			expect(screen.getByTestId('blue')).toHaveAttribute('aria-disabled', 'true');
		});
	});

	describe('Field', () => {
		it('[data-dirty]', async () => {
			await render(svelte`
				<Field.Root name="fruits">
					<CheckboxGroup defaultValue={['apple']}>
						<Field.Item>
							<Checkbox.Root value="apple" data-testid="apple" />
						</Field.Item>
						<Field.Item>
							<Checkbox.Root value="banana" data-testid="banana" />
						</Field.Item>
					</CheckboxGroup>
				</Field.Root>
			`);

			const group = screen.getByRole('group');
			const banana = screen.getByTestId('banana');

			expect(group).not.toHaveAttribute('data-dirty');

			fireEvent.click(banana);

			expect(group).toHaveAttribute('data-dirty', '');

			fireEvent.click(banana);

			expect(group).not.toHaveAttribute('data-dirty');
		});

		it('[data-filled] follows the group value even without a matching rendered checkbox', async () => {
			await render(svelte`
				<Field.Root name="fruits">
					<CheckboxGroup defaultValue={['cherry']}>
						<Field.Item>
							<Checkbox.Root value="apple" data-testid="apple" />
						</Field.Item>
					</CheckboxGroup>
				</Field.Root>
			`);

			const group = screen.getByRole('group');
			const apple = screen.getByTestId('apple');

			expect(group).toHaveAttribute('data-filled', '');

			fireEvent.click(apple);
			fireEvent.click(apple);

			expect(group).toHaveAttribute('data-filled', '');
		});

		it('keeps a required error while another required checkbox in the group is unchecked', async () => {
			const { user } = await render(svelte`
				<Form onsubmit={(event: SubmitEvent) => event.preventDefault()}>
					<Field.Root name="protocols">
						<CheckboxGroup defaultValue={[]}>
							<Field.Item>
								<Checkbox.Root value="http" data-testid="checkbox" required />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="https" data-testid="checkbox" required />
							</Field.Item>
						</CheckboxGroup>
						<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
					</Field.Root>
					<button type="submit">submit</button>
				</Form>
			`);

			const checkboxes = screen.getAllByTestId('checkbox');

			await user.click(screen.getByText('submit'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			// Checking only one of the two required checkboxes must not clear the error.
			await user.click(checkboxes[1]);
			await user.click(screen.getByText('submit'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			await user.click(checkboxes[0]);
			await user.click(screen.getByText('submit'));
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('ignores a disabled required checkbox when validating the group', async () => {
			const { user } = await render(svelte`
				<Form onsubmit={(event: SubmitEvent) => event.preventDefault()}>
					<Field.Root name="protocols">
						<CheckboxGroup defaultValue={[]}>
							<Field.Item>
								<Checkbox.Root value="https" data-testid="cb-enabled" required />
							</Field.Item>
							<!-- Mounted last so it would otherwise win the shared input ref. -->
							<Field.Item>
								<Checkbox.Root value="http" data-testid="cb-disabled" required disabled />
							</Field.Item>
						</CheckboxGroup>
						<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
					</Field.Root>
					<button type="submit">submit</button>
				</Form>
			`);

			await user.click(screen.getByText('submit'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			// A disabled checkbox is exempt from constraint validation, so checking the only
			// enabled required checkbox is enough to satisfy the field.
			await user.click(screen.getByTestId('cb-enabled'));
			await user.click(screen.getByText('submit'));
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('keeps validating the remaining required checkbox after a checked sibling unmounts', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let showHttps = $state(true);
				</script>
				<Form onsubmit={(event: SubmitEvent) => event.preventDefault()}>
					<Field.Root name="protocols">
						<CheckboxGroup defaultValue={[]}>
							<Field.Item>
								<Checkbox.Root value="http" data-testid="checkbox-http" required />
							</Field.Item>
							{#if showHttps}
								<Field.Item>
									<Checkbox.Root value="https" data-testid="checkbox-https" required />
								</Field.Item>
							{/if}
						</CheckboxGroup>
						<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
					</Field.Root>
					<button type="button" onclick={() => (showHttps = false)}>remove</button>
					<button type="submit">submit</button>
				</Form>
			`);

			await user.click(screen.getByText('submit'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			// Check \`https\` (the last-mounted input that wins the shared ref), then unmount it. The shared
			// ref is now nulled, so only the registry can keep validating the still-unchecked \`http\`.
			await user.click(screen.getByTestId('checkbox-https'));
			await user.click(screen.getByText('remove'));
			await user.click(screen.getByText('submit'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			// Checking the remaining required checkbox satisfies the field.
			await user.click(screen.getByTestId('checkbox-http'));
			await user.click(screen.getByText('submit'));
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('validationMode=onChange keeps the error until every required checkbox is ticked', async () => {
			const { user } = await render(svelte`
				<Field.Root name="protocols" validationMode="onChange">
					<CheckboxGroup defaultValue={[]}>
						<Field.Item>
							<Checkbox.Root value="http" data-testid="cb-http" required />
						</Field.Item>
						<Field.Item>
							<Checkbox.Root value="https" data-testid="cb-https" required />
						</Field.Item>
					</CheckboxGroup>
					<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
				</Field.Root>
			`);

			expect(screen.queryByTestId('error')).toBe(null);

			// Ticking the second (last-mounted) checkbox must not clear the requirement on the first.
			await user.click(screen.getByTestId('cb-https'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			await user.click(screen.getByTestId('cb-http'));
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('validationMode=onBlur keeps the error until every required checkbox is ticked', async () => {
			const { user } = await render(svelte`
				<Field.Root name="protocols" validationMode="onBlur">
					<CheckboxGroup defaultValue={[]}>
						<Field.Item>
							<Checkbox.Root value="http" data-testid="cb-http" required />
						</Field.Item>
						<Field.Item>
							<Checkbox.Root value="https" data-testid="cb-https" required />
						</Field.Item>
					</CheckboxGroup>
					<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
				</Field.Root>
			`);

			await user.click(screen.getByTestId('cb-https'));
			expect(screen.queryByTestId('error')).toBe(null);

			fireEvent.blur(screen.getByTestId('cb-https'));
			expect(screen.getByTestId('error')).toHaveTextContent('required');

			await user.click(screen.getByTestId('cb-http'));
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('does not leave a stale custom error when toggling checkboxes in a group', async () => {
			const validateSpy = vi.fn((value: unknown) =>
				(value as string[]).length < 2 ? 'pick two' : null,
			);
			await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Field.Root name="protocols" validationMode="onChange" validate={validateSpy}>
						<CheckboxGroup defaultValue={[]}>
							<Field.Item>
								<Checkbox.Root value="http" data-testid="cb-http" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="https" data-testid="cb-https" />
							</Field.Item>
						</CheckboxGroup>
					</Field.Root>
				`,
				{ props: { validateSpy } },
			);

			const http = screen.getByTestId('cb-http');
			const https = screen.getByTestId('cb-https');

			fireEvent.click(http);
			expect(http).toHaveAttribute('aria-invalid', 'true');

			// Selecting both clears the field-level error; no stale custom validation result should keep
			// the group invalid.
			fireEvent.click(https);
			expect(http).not.toHaveAttribute('aria-invalid');
			expect(https).not.toHaveAttribute('aria-invalid');

			// Unticking one brings the real error back (not a phantom from a prior commit).
			fireEvent.click(http);
			expect(https).toHaveAttribute('aria-invalid', 'true');
		});

		it('clears custom validity from disabled registered inputs when the group becomes valid', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let disabled = $state(false);
					let value = $state<string[]>([]);
					const validate = (nextValue: unknown) =>
						(nextValue as string[]).length < 2 ? 'pick two' : null;
				</script>
				<Field.Root name="protocols" validationMode="onChange" {validate}>
					<CheckboxGroup {value} onValueChange={(next: string[]) => (value = next)}>
						<Field.Item>
							<Checkbox.Root value="http" data-testid="cb-http" {disabled} />
						</Field.Item>
						<Field.Item>
							<Checkbox.Root value="https" data-testid="cb-https" />
						</Field.Item>
					</CheckboxGroup>
					<button type="button" onclick={() => (disabled = true)}>disable</button>
				</Field.Root>
			`);

			await user.click(screen.getByTestId('cb-http'));

			const httpInput = document.querySelector<HTMLInputElement>(
				'input[type="checkbox"][value="http"]',
			);
			expect(httpInput?.validity.customError).toBe(true);

			await user.click(screen.getByText('disable'));
			await user.click(screen.getByTestId('cb-https'));

			expect(httpInput?.validity.customError).toBe(false);
		});

		it('prop: validationMode=onSubmit', async () => {
			const validateSpy = vi.fn((value: unknown) => {
				const v = value as string[];
				if (v.length === 0) {
					return 'custom error 1';
				}
				if (v.length < 2) {
					return 'custom error 2';
				}
				if (v.includes('two')) {
					return 'custom error 3';
				}
				return null;
			});
			const { user } = await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Form>
						<Field.Root validate={validateSpy} name="test">
							<CheckboxGroup defaultValue={[]}>
								<Field.Item>
									<Checkbox.Root value="one" data-testid="checkbox" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="two" data-testid="checkbox" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="three" data-testid="checkbox" />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { validateSpy } },
			);

			const checkboxes = screen.getAllByTestId('checkbox');
			const [checkbox1, checkbox2, checkbox3] = checkboxes;
			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

			await user.click(checkbox2);
			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

			await user.click(screen.getByText('submit'));
			checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid'));

			await user.click(checkbox1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['two', 'one']);
			checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid'));
			await user.click(checkbox2);
			await user.click(checkbox3);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['one', 'three']);
			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
		});

		it('prop: validationMode=onChange', async () => {
			const validateSpy = vi.fn((value: unknown) => {
				const v = value as string[];
				return v.includes('one') ? 'error' : null;
			});
			await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Field.Root validationMode="onChange" validate={validateSpy} name="apple">
						<CheckboxGroup defaultValue={['one']}>
							<Field.Item>
								<Checkbox.Root value="one" data-testid="checkbox" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="two" data-testid="checkbox" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="three" data-testid="checkbox" />
							</Field.Item>
						</CheckboxGroup>
					</Field.Root>
				`,
				{ props: { validateSpy } },
			);

			const checkboxes = screen.getAllByTestId('checkbox');
			const [checkbox1, checkbox2, checkbox3] = checkboxes;

			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

			fireEvent.click(checkbox1);
			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

			fireEvent.click(checkbox2);
			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['two']);

			fireEvent.click(checkbox1);
			checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
			expect(validateSpy.mock.calls.length).toBe(3);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['two', 'one']);

			fireEvent.click(checkbox3);
			checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
		});

		it('validates with the group value when toggling the parent checkbox', async () => {
			const validateSpy = vi.fn((_value: unknown) => null);

			const { user } = await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Field.Root validationMode="onChange" validate={validateSpy} name="fruits">
						<CheckboxGroup allValues={['apple', 'orange']}>
							<Checkbox.Root parent data-testid="parent" />
							<Checkbox.Root value="apple" />
							<Checkbox.Root value="orange" />
						</CheckboxGroup>
					</Field.Root>
				`,
				{ props: { validateSpy } },
			);

			const parent = screen.getByTestId('parent');

			await user.click(parent);
			expect(validateSpy).toHaveBeenCalledTimes(1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['apple', 'orange']);

			await user.click(parent);
			expect(validateSpy).toHaveBeenCalledTimes(2);
			expect(validateSpy.mock.lastCall?.[0]).toEqual([]);
		});

		it('revalidates when the controlled value changes externally', async () => {
			const validateSpy = vi.fn((value: unknown) => {
				const values = value as string[];
				return values.includes('one') ? 'error' : null;
			});

			await render(
				svelte`
					<script lang="ts">
						let { validateSpy } = $props();
						let selected = $state<string[]>([]);
					</script>
					<Field.Root validationMode="onChange" validate={validateSpy} name="apple">
						<CheckboxGroup value={selected}>
							<Field.Item>
								<Checkbox.Root value="one" data-testid="checkbox" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="two" data-testid="checkbox" />
							</Field.Item>
						</CheckboxGroup>
					</Field.Root>
					<button type="button" onclick={() => (selected = ['one'])}>Select externally</button>
				`,
				{ props: { validateSpy } },
			);

			const checkboxes = screen.getAllByTestId('checkbox');
			const toggle = screen.getByText('Select externally');

			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));
			const initialCallCount = validateSpy.mock.calls.length;

			fireEvent.click(toggle);

			expect(validateSpy.mock.calls.length).toBe(initialCallCount + 1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['one']);
			checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
		});

		it('prop: validationMode=onBlur', async () => {
			const validateSpy = vi.fn((value: unknown) => {
				const v = value as string[];
				return v.includes('one') ? 'error' : null;
			});
			await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Field.Root validationMode="onBlur" validate={validateSpy} name="apple">
						<CheckboxGroup defaultValue={['one']}>
							<Field.Item>
								<Checkbox.Root value="one" data-testid="checkbox" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="two" data-testid="checkbox" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="three" data-testid="checkbox" />
							</Field.Item>
						</CheckboxGroup>
						<Field.Error data-testid="error" />
					</Field.Root>
				`,
				{ props: { validateSpy } },
			);

			const checkboxes = screen.getAllByTestId('checkbox');
			const [checkbox1, , checkbox3] = checkboxes;

			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

			fireEvent.click(checkbox1);
			expect(validateSpy.mock.calls.length).toBe(0);
			fireEvent.blur(checkbox1);
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.lastCall?.[0]).toEqual([]);

			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

			fireEvent.click(checkbox3);
			expect(validateSpy.mock.calls.length).toBe(1);
			fireEvent.blur(checkbox3);
			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['three']);

			checkboxes.forEach((checkbox) => expect(checkbox).not.toHaveAttribute('aria-invalid'));

			fireEvent.click(checkbox1);
			expect(validateSpy.mock.calls.length).toBe(2);
			fireEvent.blur(checkbox1);
			expect(validateSpy.mock.calls.length).toBe(3);
			expect(validateSpy.mock.lastCall?.[0]).toEqual(['three', 'one']);

			checkboxes.forEach((checkbox) => expect(checkbox).toHaveAttribute('aria-invalid', 'true'));
		});
	});

	describe('Field.Label', () => {
		const SharedFieldRootGroup = svelte`
			<script lang="ts">
				let { nativeButton } = $props();
			</script>
			<Field.Root name="apples">
				<Field.Label>Apples</Field.Label>
				<CheckboxGroup allValues={['fuji', 'gala']}>
					<Checkbox.Root parent data-testid="parent" {nativeButton} render={nativeButton ? 'button' : undefined} />
					<Checkbox.Root value="fuji" data-testid="fuji" {nativeButton} render={nativeButton ? 'button' : undefined} />
					<Checkbox.Root value="gala" data-testid="gala" {nativeButton} render={nativeButton ? 'button' : undefined} />
				</CheckboxGroup>
			</Field.Root>
		`;

		// `expectedCount` is required: a set of unique ids is trivially unique when it is empty,
		// so a regression that drops every id would otherwise pass.
		function expectUniqueIds(expectedCount: number) {
			const ids = Array.from(document.querySelectorAll('[id]'), (element) => element.id);
			expect(ids).toHaveLength(expectedCount);
			expect(new Set(ids).size).toBe(ids.length);
		}

		it.each([false, true])(
			'keeps checkbox ids unique when the group shares one Field.Root (nativeButton=%s)',
			async (nativeButton) => {
				await render(SharedFieldRootGroup, { props: { nativeButton } });

				expectUniqueIds(nativeButton ? 4 : 7);
				// Queried without `hidden`, so the relationship has to reach the exposed checkboxes
				// rather than the hidden inputs behind them.
				expect(screen.getByTestId('parent').getAttribute('aria-controls')!.split(' ')).toEqual([
					screen.getByTestId('fuji').id,
					screen.getByTestId('gala').id,
				]);
			},
		);

		// PENDING(ssr-harness): needs a server renderer in the test harness.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip.each([false, true])(
			'keeps checkbox ids unique in a shared Field.Root during SSR (nativeButton=%s)',
			(nativeButton) => {
				renderToString(SharedFieldRootGroup, { props: { nativeButton } });
				expectUniqueIds(nativeButton ? 4 : 7);
			},
		);

		it.each([false, true])(
			'keeps ids unique without allValues in a shared Field.Root (nativeButton=%s)',
			async (nativeButton) => {
				await render(
					svelte`
						<script lang="ts">let { nativeButton } = $props();</script>
						<Field.Root name="apples">
							<Field.Label>Apples</Field.Label>
							<CheckboxGroup>
								<Checkbox.Root value="fuji" {nativeButton} render={nativeButton ? 'button' : undefined} />
								<Checkbox.Root value="gala" {nativeButton} render={nativeButton ? 'button' : undefined} />
							</CheckboxGroup>
						</Field.Root>
					`,
					{ props: { nativeButton } },
				);

				expectUniqueIds(nativeButton ? 3 : 5);
			},
		);

		// The suppression runs in a layout effect, so server markup still carries the `htmlFor`
		// the provider resolved before the group registered.
		// PENDING(ssr-harness): needs server rendering and hydration in the test harness.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('labels the group rather than pointing Field.Label at one checkbox inside it', async () => {
			const { hydrate } = renderToString(SharedFieldRootGroup, { props: { nativeButton: false } });

			expect(screen.getByText('Apples')).toHaveAttribute('for');

			hydrate();

			const label = screen.getByText('Apples');
			await waitFor(() => {
				expect(label).not.toHaveAttribute('for');
			});
			expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby', label.id);
		});

		it('gives each checkbox in a shared Field.Root its own accessible name', async () => {
			await render(svelte`
				<Field.Root name="apples">
					<CheckboxGroup allValues={['fuji', 'gala']}>
						<label>
							<Checkbox.Root parent data-testid="parent" />
							All
						</label>
						<label>
							<Checkbox.Root value="fuji" data-testid="fuji" />
							Fuji
						</label>
						<label>
							<Checkbox.Root value="gala" data-testid="gala" />
							Gala
						</label>
					</CheckboxGroup>
				</Field.Root>
			`);

			['All', 'Fuji', 'Gala'].forEach((name, index) => {
				const testId = ['parent', 'fuji', 'gala'][index];
				const labelId = screen.getByTestId(testId).getAttribute('aria-labelledby')!;
				expect(document.getElementById(labelId)).toHaveTextContent(name);
			});
		});

		// PENDING(ssr-harness): needs a server renderer in the test harness.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip.each([
			{ nativeButton: false, parent: false },
			{ nativeButton: true, parent: false },
			{ nativeButton: false, parent: true },
			{ nativeButton: true, parent: true },
		])(
			'associates Field.Label with a grouped Checkbox during SSR (nativeButton=$nativeButton, parent=$parent)',
			({ nativeButton, parent }) => {
				renderToString(
					svelte`
						<script lang="ts">let { nativeButton, parent } = $props();</script>
						<Field.Root name="apple">
							<CheckboxGroup allValues={['fuji']}>
								<Field.Item>
									<Field.Label data-testid="label">Fuji</Field.Label>
									<Checkbox.Root
										{parent}
										value={parent ? undefined : 'fuji'}
										{nativeButton}
										render={nativeButton ? 'button' : undefined}
									/>
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
					`,
					{ props: { nativeButton, parent } },
				);

				const control = nativeButton
					? screen.getByRole('checkbox')
					: document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
				expect(control.id).not.toBe('');
				expect(screen.getByTestId('label')).toHaveAttribute('for', control.id);
			},
		);

		// PENDING(ssr-harness): needs server rendering and hydration in the test harness.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip.each([false, true])(
			'points parent aria-controls at the children once they register (nativeButton=%s)',
			async (nativeButton) => {
				const { hydrate } = renderToString(
					svelte`
						<script lang="ts">let { nativeButton } = $props();</script>
						<Field.Root name="apple">
							<CheckboxGroup allValues={['fuji']}>
								<Field.Item>
									<Field.Label data-testid="label">All</Field.Label>
									<Checkbox.Root parent data-testid="parent" {nativeButton} render={nativeButton ? 'button' : undefined} />
								</Field.Item>
								<Field.Item>
									<Field.Label data-testid="label">Fuji</Field.Label>
									<Checkbox.Root value="fuji" data-testid="fuji" {nativeButton} render={nativeButton ? 'button' : undefined} />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
					`,
					{ props: { nativeButton } },
				);

				// Server markup claims nothing: the parent can't control a child that hasn't mounted.
				expect(screen.getByTestId('parent')).not.toHaveAttribute('aria-controls');

				// Each label must reach its own item's labelable element: the button itself with
				// \`nativeButton\`, the hidden input rendered next to it otherwise.
				[screen.getByTestId('parent'), screen.getByTestId('fuji')].forEach((control, index) => {
					const labelable = nativeButton ? control : control.nextElementSibling;
					expect(labelable).not.toBe(null);
					expect(screen.getAllByTestId('label')[index]).toHaveAttribute('for', labelable!.id);
				});

				hydrate();

				// Queried without \`hidden\`, so the relationship has to reach the exposed checkbox
				// rather than the hidden input behind it.
				await waitFor(() => {
					expect(screen.getByTestId('parent')).toHaveAttribute(
						'aria-controls',
						screen.getByTestId('fuji').id,
					);
				});
			},
		);

		it('implicit association', async () => {
			const changeSpy = vi.fn();
			await render(
				svelte`
					<script lang="ts">let { changeSpy } = $props();</script>
					<Field.Root name="apple">
						<CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
							<Field.Item>
								<Field.Label data-testid="label">
									<Checkbox.Root value="fuji-apple" />
									Fuji
								</Field.Label>
							</Field.Item>
							<Field.Item>
								<Field.Label data-testid="label">
									<Checkbox.Root value="gala-apple" />
									Gala
								</Field.Label>
							</Field.Item>
							<Field.Item>
								<Field.Label data-testid="label">
									<Checkbox.Root value="granny-smith-apple" onCheckedChange={changeSpy} />
									Granny Smith
								</Field.Label>
							</Field.Item>
						</CheckboxGroup>
					</Field.Root>
				`,
				{ props: { changeSpy } },
			);

			const checkboxes = screen.getAllByRole('checkbox');
			const labels = screen.getAllByTestId('label');
			const inputs = document.querySelectorAll('input[type="checkbox"]');

			checkboxes.forEach((checkbox, index) => {
				const label = labels[index];
				const input = inputs[index];

				expect(label.getAttribute('for')).not.toBe(null);
				expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
				expect(label.getAttribute('id')).not.toBe(null);
				expect(label.getAttribute('id')).toBe(checkbox.getAttribute('aria-labelledby'));
			});

			fireEvent.click(labels[2]);
			expect(changeSpy.mock.calls.length).toBe(1);
		});

		it('explicit association', async () => {
			const changeSpy = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { changeSpy } = $props();</script>
					<Field.Root name="apple">
						<CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
							<Field.Item>
								<Checkbox.Root value="fuji-apple" />
								<Field.Label data-testid="label">Fuji</Field.Label>
								<Field.Description data-testid="description">
									A fuji apple is the round, edible fruit of an apple tree
								</Field.Description>
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="gala-apple" onCheckedChange={changeSpy} />
								<Field.Label data-testid="label">Gala</Field.Label>
								<Field.Description data-testid="description">
									A gala apple is the round, edible fruit of an apple tree
								</Field.Description>
							</Field.Item>
						</CheckboxGroup>
					</Field.Root>
				`,
				{ props: { changeSpy } },
			);

			const checkboxes = screen.getAllByRole('checkbox');
			const labels = screen.getAllByTestId('label');
			const descriptions = screen.getAllByTestId('description');
			const inputs = document.querySelectorAll('input[type="checkbox"]');

			checkboxes.forEach((checkbox, index) => {
				const label = labels[index];
				const description = descriptions[index];
				const input = inputs[index];

				expect(label.getAttribute('for')).not.toBe(null);
				expect(label.getAttribute('for')).toBe(input.getAttribute('id'));
				expect(label.getAttribute('id')).not.toBe(null);
				expect(label.getAttribute('id')).toBe(checkbox.getAttribute('aria-labelledby'));
				expect(description.getAttribute('id')).not.toBe(null);
				expect(description.getAttribute('id')).toBe(checkbox.getAttribute('aria-describedby'));
			});

			fireEvent.click(screen.getByText('Gala'));
			expect(changeSpy.mock.calls.length).toBe(1);
		});
	});

	describe('Field.Description', () => {
		it('links the group and individual checkboxes', async () => {
			await render(svelte`
				<Field.Root name="apple">
					<CheckboxGroup defaultValue={[]} aria-describedby="external-description">
						<Field.Description data-testid="group-description">Group description</Field.Description>
						<Field.Item>
							<Field.Label>
								<Checkbox.Root value="fuji-apple" aria-describedby="checkbox-description" />
								Fuji
							</Field.Label>
						</Field.Item>
					</CheckboxGroup>
				</Field.Root>
			`);

			const groupDescription = screen.getByTestId('group-description');
			const groupDescriptionId = groupDescription.getAttribute('id');
			expect(groupDescriptionId).not.toBe(null);
			expect(screen.getByRole('group').getAttribute('aria-describedby')).toContain(
				groupDescriptionId,
			);
			expect(screen.getByRole('checkbox').getAttribute('aria-describedby')).toContain(
				groupDescriptionId,
			);
			expect(screen.getByRole('checkbox')).toHaveAttribute(
				'aria-describedby',
				`checkbox-description ${groupDescriptionId}`,
			);
			expect(screen.getByRole('group')).toHaveAttribute(
				'aria-describedby',
				`external-description ${groupDescriptionId}`,
			);
		});
	});

	describe('Form values', () => {
		it('projects selected enabled checkboxes while preserving the logical validation value', async () => {
			const handleSubmit = vi.fn();
			const validateGroup = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);
			const validateOther = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit, validateGroup, validateOther } = $props();
						let disabled = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit} data-testid="form">
						<Field.Root name="fruits" validate={validateGroup}>
							<CheckboxGroup defaultValue={['apple', 'banana']}>
								<Checkbox.Root value="apple" />
								<Checkbox.Root value="banana" {disabled} />
							</CheckboxGroup>
						</Field.Root>
						<Field.Root name="other" validate={validateOther}>
							<Field.Control defaultValue="value" />
						</Field.Root>
						<button type="button" onclick={() => (disabled = false)}>Enable</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, validateGroup, validateOther } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(validateGroup).toHaveBeenLastCalledWith(['apple', 'banana'], {
				fruits: ['apple'],
				other: 'value',
			});
			expect(validateOther.mock.lastCall?.[1].fruits).toEqual(['apple']);
			expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(['apple']);

			fireEvent.click(screen.getByText('Enable'));
			fireEvent.click(screen.getByText('Submit'));

			expect(validateGroup).toHaveBeenLastCalledWith(['apple', 'banana'], {
				fruits: ['apple', 'banana'],
				other: 'value',
			});
			expect(validateOther.mock.lastCall?.[1].fruits).toEqual(['apple', 'banana']);
			expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(['apple', 'banana']);
		});

		it('omits selected unmounted checkboxes while retaining group state across remounts', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let mounted = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="fruits">
							<CheckboxGroup defaultValue={['apple', 'banana']}>
								<Checkbox.Root value="apple" />
								{#if mounted}
									<Checkbox.Root value="banana" data-testid="banana" />
								{/if}
							</CheckboxGroup>
						</Field.Root>
						<button type="button" onclick={() => (mounted = !mounted)}>Toggle</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('Toggle'));
			fireEvent.click(screen.getByText('Submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });

			fireEvent.click(screen.getByText('Toggle'));
			expect(screen.getByTestId('banana')).toHaveAttribute('aria-checked', 'true');

			fireEvent.click(screen.getByText('Submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple', 'banana'] });
		});

		it('preserves the logical field-name value when Checkbox.Root has no value prop', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="fruits">
							<CheckboxGroup defaultValue={['fruits']}>
								<Checkbox.Root />
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['fruits'] });
		});

		it('updates duplicate-value registrations before a parent layout effect submits', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let trimmed = $state(false);
						let formRef = $state<HTMLFormElement | null>(null);

						// React's parent layout effect runs after its children's layout effects.
						$effect(() => {
							if (trimmed) {
								formRef?.requestSubmit();
							}
						});
					</script>
					<Form bind:ref={formRef} onFormSubmit={handleSubmit}>
						<Field.Root name="items">
							<CheckboxGroup defaultValue={['one', 'two']}>
								{#if !trimmed}
									<Checkbox.Root value="one" />
								{/if}
								<Checkbox.Root value="two" />
								{#if !trimmed}
									<Checkbox.Root value="two" />
								{/if}
							</CheckboxGroup>
						</Field.Root>
						<button type="button" onclick={() => (trimmed = true)}>Trim</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('Trim'));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ items: ['two'] });
		});

		it('omits selected checkboxes associated with another form', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<form id="external-form"></form>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="fruits">
							<CheckboxGroup defaultValue={['apple', 'banana']}>
								<Checkbox.Root value="apple" />
								<Checkbox.Root value="banana" form="external-form" />
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
		});

		it('includes a context-portaled checkbox without native form association', async () => {
			const handleSubmit = vi.fn();
			const portalContainer = document.createElement('div');
			document.body.append(portalContainer);

			await render(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { handleSubmit, portalContainer } = $props();
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="fruits">
							<CheckboxGroup defaultValue={['apple']}>
								<TestPortal container={portalContainer}>
									<Checkbox.Root value="apple" />
								</TestPortal>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, portalContainer } },
			);

			fireEvent.click(screen.getByText('Submit'));

			// Field registration is context-driven, so a portaled checkbox with no explicit \`form\`
			// association still projects its value into \`onFormSubmit\`, like other field controls.
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
			portalContainer.remove();
		});

		it('includes a group fully portaled outside the form element', async () => {
			const handleSubmit = vi.fn();
			const portalContainer = document.createElement('div');
			document.body.append(portalContainer);

			await render(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { handleSubmit, portalContainer } = $props();
					</script>
					<Form onFormSubmit={handleSubmit}>
						<TestPortal container={portalContainer}>
							<Field.Root name="fruits">
								<CheckboxGroup defaultValue={['apple', 'banana']}>
									<Checkbox.Root value="apple" />
									<Checkbox.Root value="banana" disabled />
								</CheckboxGroup>
							</Field.Root>
						</TestPortal>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, portalContainer } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
			portalContainer.remove();
		});

		it('includes a portaled checkbox explicitly associated with the Form', async () => {
			const handleSubmit = vi.fn();
			const portalContainer = document.createElement('div');
			document.body.append(portalContainer);

			await render(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { handleSubmit, portalContainer } = $props();
					</script>
					<Form id="current-form" onFormSubmit={handleSubmit}>
						<Field.Root name="fruits">
							<CheckboxGroup defaultValue={['apple']}>
								<TestPortal container={portalContainer}>
									<Checkbox.Root value="apple" form="current-form" />
								</TestPortal>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, portalContainer } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });
			portalContainer.remove();
		});

		it('omits checkboxes disabled by a fieldset', async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);

			await render(
				svelte`
					<script lang="ts">let { handleSubmit, validate } = $props();</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="fruits">
							<CheckboxGroup defaultValue={['apple', 'banana']}>
								<Checkbox.Root value="apple" />
								<fieldset disabled>
									<Checkbox.Root value="banana" />
								</fieldset>
							</CheckboxGroup>
						</Field.Root>
						<Field.Root name="other" {validate}>
							<Field.Control defaultValue="value" />
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, validate } },
			);

			fireEvent.click(screen.getByText('Submit'));

			expect(validate.mock.lastCall?.[1].fruits).toEqual(['apple']);
			expect(handleSubmit.mock.lastCall?.[0].fruits).toEqual(['apple']);
		});
	});

	describe.skipIf(isJSDOM)('Form', () => {
		it('includes the checkbox group value in form submission', async () => {
			const handleFormData = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleFormData } = $props();</script>
					<Form
						onsubmit={(event: SubmitEvent) => {
							event.preventDefault();
							const formData = new FormData(event.currentTarget as HTMLFormElement);
							handleFormData(formData.getAll('apple'));
						}}
					>
						<Field.Root name="apple">
							<CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
								<Field.Item>
									<Checkbox.Root value="fuji-apple" data-testid="button-1" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="gala-apple" data-testid="button-2" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="granny-smith-apple" data-testid="button-3" />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleFormData } },
			);

			const submit = screen.getByRole('button');
			fireEvent.click(submit);
			expect(handleFormData).toHaveBeenCalledWith(['fuji-apple', 'gala-apple']);
		});

		it('is validated as a group upon form submission', async () => {
			const validateSpy = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Form onsubmit={(event: SubmitEvent) => event.preventDefault()}>
						<Field.Root name="apple" validate={validateSpy}>
							<CheckboxGroup defaultValue={['fuji-apple', 'gala-apple']}>
								<Field.Item>
									<Checkbox.Root value="fuji-apple" data-testid="button-1" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="gala-apple" data-testid="button-2" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="granny-smith-apple" data-testid="button-3" />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { validateSpy } },
			);

			const submit = screen.getByRole('button');
			fireEvent.click(submit);
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0][0]).toEqual(['fuji-apple', 'gala-apple']);
		});

		it('focuses the first checkbox when the field receives an error from Form', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let errors = $state<Record<string, string | string[]>>({});
				</script>
				<Form
					{errors}
					onsubmit={(event: SubmitEvent) => {
						event.preventDefault();
						errors = { group: 'server error' };
					}}
				>
					<Field.Root name="group" data-testid="field">
						<CheckboxGroup defaultValue={['one']}>
							<Field.Item>
								<Checkbox.Root value="one" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="two" />
							</Field.Item>
						</CheckboxGroup>
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);
			expect(screen.queryByTestId('error')).toBe(null);
			const submit = screen.getByText('Submit');
			await user.click(submit);

			const [checkbox1] = screen.getAllByRole('checkbox');
			expect(checkbox1).toHaveFocus();
			expect(checkbox1).toHaveAttribute('aria-invalid', 'true');
			expect(screen.queryByTestId('error')).toHaveTextContent('server error');
		});

		it('focuses the invalid checkbox when a later checkbox in the group fails validation', async () => {
			const { user } = await render(svelte`
				<Form>
					<Field.Root name="group">
						<CheckboxGroup defaultValue={['one']}>
							<Field.Item>
								<Checkbox.Root value="one" data-testid="checkbox" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="two" data-testid="checkbox" required />
							</Field.Item>
						</CheckboxGroup>
						<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			const checkboxes = screen.getAllByTestId('checkbox');

			await user.click(screen.getByText('Submit'));

			expect(screen.getByTestId('error')).toHaveTextContent('required');
			expect(checkboxes[1]).toHaveFocus();
		});

		it('ignores required checkboxes associated with a different form', async () => {
			const handleSubmit = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">let { handleSubmit } = $props();</script>
					<form id="external-form"></form>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group">
							<CheckboxGroup defaultValue={[]}>
								<Checkbox.Root value="external" form="external-form" required />
								<Checkbox.Root value="current" />
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).toHaveBeenCalledOnce();
		});

		it('stops validating a checkbox after it changes form owner', async () => {
			const handleSubmit = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let external = $state(false);
					</script>
					<form id="external-form"></form>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group">
							<CheckboxGroup defaultValue={[]}>
								<Checkbox.Root value="checkbox" form={external ? 'external-form' : undefined} required />
							</CheckboxGroup>
						</Field.Root>
						<button type="button" onclick={() => (external = true)}>Move</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			await user.click(screen.getByText('Submit'));
			expect(handleSubmit).not.toHaveBeenCalled();

			await user.click(screen.getByText('Move'));
			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).toHaveBeenCalledOnce();
		});

		it('validates and focuses required portaled checkboxes within the form', async () => {
			const handleSubmit = vi.fn();
			const portalContainer = document.createElement('div');
			document.body.append(portalContainer);

			const { user } = await render(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { handleSubmit, portalContainer } = $props();
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group">
							<CheckboxGroup defaultValue={[]}>
								<TestPortal container={portalContainer}>
									<Checkbox.Root value="portaled" required data-testid="portaled" />
								</TestPortal>
								<Checkbox.Root value="current" />
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, portalContainer } },
			);

			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('portaled')).toHaveFocus();

			await user.click(screen.getByTestId('portaled'));
			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).toHaveBeenCalledOnce();
			portalContainer.remove();
		});

		it('ignores a checkbox portaled into another form without a form attribute', async () => {
			const handleSubmit = vi.fn();
			const externalForm = document.createElement('form');
			document.body.append(externalForm);

			const { user } = await render(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { handleSubmit, externalForm } = $props();
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group">
							<CheckboxGroup defaultValue={[]}>
								<TestPortal container={externalForm}>
									<Checkbox.Root value="external" required />
								</TestPortal>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, externalForm } },
			);

			await user.click(screen.getByText('Submit'));

			expect(handleSubmit).toHaveBeenCalledOnce();
			externalForm.remove();
		});

		it('skips a checkbox disabled by a fieldset when focusing Form errors', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let errors = $state<Record<string, string | string[]>>({});
				</script>
				<Form
					{errors}
					onsubmit={(event: SubmitEvent) => {
						event.preventDefault();
						errors = { group: 'server error' };
					}}
				>
					<Field.Root name="group">
						<CheckboxGroup defaultValue={[]}>
							<fieldset disabled>
								<Checkbox.Root value="disabled" data-testid="disabled" />
							</fieldset>
							<Checkbox.Root value="enabled" data-testid="enabled" />
						</CheckboxGroup>
						<Field.Error />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Submit'));

			expect(screen.getByTestId('enabled')).toHaveFocus();
			expect(screen.getByTestId('disabled')).not.toHaveFocus();
		});

		it('focuses a remaining checkbox when Form errors unmount the first checkbox', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let showFirst = $state(true);
					let errors = $state<Record<string, string | string[]>>({});
				</script>
				<Form
					{errors}
					onsubmit={(event: SubmitEvent) => {
						event.preventDefault();
						showFirst = false;
						errors = { group: 'server error' };
					}}
				>
					<Field.Root name="group">
						<CheckboxGroup defaultValue={[]}>
							{#if showFirst}
								<Checkbox.Root value="one" data-testid="first" />
							{/if}
							<Checkbox.Root value="two" data-testid="second" />
						</CheckboxGroup>
						<Field.Error />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Submit'));

			expect(screen.queryByTestId('first')).toBe(null);
			expect(screen.getByTestId('second')).toHaveFocus();
		});

		it('unblocks submission after every checkbox in the group unmounts', async () => {
			const handleSubmit = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let mounted = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group">
							<CheckboxGroup defaultValue={[]}>
								{#if mounted}
									<Checkbox.Root value="one" required data-testid="checkbox" />
								{/if}
							</CheckboxGroup>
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

			expect(handleSubmit).toHaveBeenCalledOnce();
		});

		it('still runs custom validation after every checkbox in the group unmounts', async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((value: unknown) =>
				(value as string[]).length > 0 ? null : 'required',
			);

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { handleSubmit, validate } = $props();
						let mounted = $state(true);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group" {validate}>
							<CheckboxGroup defaultValue={[]}>
								{#if mounted}
									<Checkbox.Root value="one" data-testid="checkbox" />
								{/if}
							</CheckboxGroup>
						</Field.Root>
						<button type="button" onclick={() => (mounted = false)}>Remove</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, validate } },
			);

			await user.click(screen.getByText('Remove'));

			validate.mockClear();
			await user.click(screen.getByText('Submit'));

			// The custom validator still runs against the preserved value and blocks submission, even
			// though no checkbox is mounted to carry a native constraint.
			expect(validate).toHaveBeenCalled();
			expect(handleSubmit).not.toHaveBeenCalled();
		});

		it('clears a custom error when an inputless group becomes valid after submission', async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((value: unknown) =>
				(value as string[]).length > 0 ? null : 'required',
			);

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { handleSubmit, validate } = $props();
						let mounted = $state(true);
						let value = $state<string[]>([]);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="group" {validate}>
							<CheckboxGroup {value}>
								{#if mounted}
									<Checkbox.Root value="one" />
								{/if}
							</CheckboxGroup>
							<Field.Error />
						</Field.Root>
						<button type="button" onclick={() => (mounted = false)}>Remove</button>
						<button type="button" onclick={() => (value = ['one'])}>Select</button>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { handleSubmit, validate } },
			);

			await user.click(screen.getByText('Submit'));
			expect(screen.getByText('required')).not.toBe(null);

			await user.click(screen.getByText('Remove'));
			await user.click(screen.getByText('Select'));

			expect(screen.queryByText('required')).toBe(null);

			await user.click(screen.getByText('Submit'));
			expect(handleSubmit).toHaveBeenCalledOnce();
		});

		it.each(['onSubmit', 'onBlur'] as const)(
			'does not validate on change with validationMode=%s after the final checkbox unmounts',
			async (validationMode) => {
				const validate = vi.fn((..._args: unknown[]) => 'invalid');

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { validate, validationMode } = $props();
							let mounted = $state(true);
							let value = $state<string[]>([]);
						</script>
						<Form>
							<Field.Root name="group" {validationMode} {validate}>
								<CheckboxGroup {value}>
									{#if mounted}
										<Checkbox.Root value="one" />
									{/if}
								</CheckboxGroup>
							</Field.Root>
							<button type="button" onclick={() => (mounted = false)}>Remove</button>
							<button type="button" onclick={() => (value = ['one'])}>Select</button>
							<button type="submit">Submit</button>
						</Form>
					`,
					{ props: { validate, validationMode } },
				);

				await user.click(screen.getByText('Remove'));
				validate.mockClear();
				await user.click(screen.getByText('Select'));

				expect(validate).not.toHaveBeenCalled();

				await user.click(screen.getByText('Submit'));

				expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: [] });
			},
		);

		it.each(['onSubmit', 'onBlur'] as const)(
			'respects validationMode=%s when a controlled group starts without inputs',
			async (validationMode) => {
				const validate = vi.fn((..._args: unknown[]) => 'invalid');

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { validate, validationMode } = $props();
							let value = $state<string[]>([]);
						</script>
						<Form>
							<Field.Root name="group" {validationMode} {validate}>
								<CheckboxGroup {value} />
							</Field.Root>
							<button type="button" onclick={() => (value = ['one'])}>Select one</button>
							<button type="button" onclick={() => (value = ['two'])}>Select two</button>
							<button type="submit">Submit</button>
						</Form>
					`,
					{ props: { validate, validationMode } },
				);

				validate.mockClear();
				await user.click(screen.getByText('Select one'));

				expect(validate).not.toHaveBeenCalled();

				await user.click(screen.getByText('Submit'));

				expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: [] });

				await user.click(screen.getByText('Select two'));

				expect(validate).toHaveBeenCalledTimes(validationMode === 'onSubmit' ? 2 : 1);
			},
		);

		it('validates an inputless controlled group on change with validationMode=onChange', async () => {
			const validate = vi.fn((..._args: unknown[]) => null);

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { validate } = $props();
						let value = $state<string[]>([]);
					</script>
					<Field.Root name="group" validationMode="onChange" {validate}>
						<CheckboxGroup {value} />
						<button type="button" onclick={() => (value = ['one'])}>Select</button>
					</Field.Root>
				`,
				{ props: { validate } },
			);
			validate.mockClear();

			await user.click(screen.getByText('Select'));

			expect(validate).toHaveBeenCalledExactlyOnceWith(['one'], { group: ['one'] });
		});

		it('validates an initially empty group through the imperative action', async () => {
			const validate = vi.fn((..._args: unknown[]) => 'invalid');

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { validate } = $props();
						const actionsRef: { current: { validate: () => void } | null } = { current: null };
					</script>
					<Field.Root name="group" {actionsRef} {validate}>
						<CheckboxGroup defaultValue={[]} />
						<button type="button" onclick={() => actionsRef.current?.validate()}>Validate</button>
					</Field.Root>
				`,
				{ props: { validate } },
			);
			validate.mockClear();

			await user.click(screen.getByText('Validate'));

			expect(validate).toHaveBeenCalledExactlyOnceWith([], { group: [] });
		});

		it('skips a disabled representative checkbox on a later focus attempt', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let firstDisabled = $state(false);
					let errors = $state<Record<string, string | string[]>>({});
				</script>
				<Form
					{errors}
					onsubmit={(event: SubmitEvent) => {
						event.preventDefault();
						errors = { group: 'server error' };
					}}
				>
					<Field.Root name="group">
						<CheckboxGroup defaultValue={[]}>
							<Checkbox.Root value="one" data-testid="first" disabled={firstDisabled} />
							<Checkbox.Root value="two" data-testid="second" />
						</CheckboxGroup>
						<Field.Error />
					</Field.Root>
					<button type="button" onclick={() => (firstDisabled = true)}>Disable first</button>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Submit'));
			expect(screen.getByTestId('first')).toHaveFocus();

			await user.click(screen.getByText('Disable first'));
			await user.click(screen.getByText('Submit'));

			expect(screen.getByTestId('second')).toHaveFocus();
		});

		it('focuses the first child checkbox instead of a parent checkbox for Form errors', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let errors = $state<Record<string, string | string[]>>({});
				</script>
				<Form
					{errors}
					onsubmit={(event: SubmitEvent) => {
						event.preventDefault();
						errors = { group: 'server error' };
					}}
				>
					<Field.Root name="group">
						<CheckboxGroup defaultValue={[]} allValues={['one', 'two']}>
							<Checkbox.Root parent data-testid="parent" />
							<Checkbox.Root value="one" data-testid="first" />
							<Checkbox.Root value="two" />
						</CheckboxGroup>
						<Field.Error />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Submit'));

			expect(screen.getByTestId('first')).toHaveFocus();
			expect(screen.getByTestId('parent')).not.toHaveFocus();
		});

		it('focuses a later invalid field when an inputless group is invalid without a control', async () => {
			const { user } = await render(svelte`
				<Form>
					<Field.Root name="group" validate={() => 'Invalid group'}>
						<CheckboxGroup value={[]} />
					</Field.Root>
					<Field.Root name="email">
						<Field.Control required data-testid="email" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Submit'));

			// The group is invalid but has no focusable control, so focus must skip to the next invalid field.
			expect(screen.getByTestId('email')).toHaveFocus();
		});

		it('focuses a later invalid field when every checkbox in an invalid group is disabled', async () => {
			const { user } = await render(svelte`
				<Form>
					<Field.Root name="group" validate={() => 'Invalid group'}>
						<CheckboxGroup defaultValue={[]}>
							<Checkbox.Root value="one" disabled />
						</CheckboxGroup>
					</Field.Root>
					<Field.Root name="email">
						<Field.Control required data-testid="email" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByText('Submit'));

			expect(screen.getByTestId('email')).toHaveFocus();
		});

		it('excludes parent checkboxes from form submission', async () => {
			const allValues = ['fuji-apple', 'gala-apple', 'granny-smith-apple'];
			const handleFormData = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { allValues, handleFormData } = $props();
						let value = $state<string[]>(['fuji-apple', 'gala-apple']);
					</script>
					<Form
						onsubmit={(event: SubmitEvent) => {
							event.preventDefault();
							const formData = new FormData(event.currentTarget as HTMLFormElement);
							handleFormData(formData.getAll('apple'));
						}}
					>
						<Field.Root name="apple">
							<CheckboxGroup {value} onValueChange={(next: string[]) => (value = next)} {allValues}>
								<Field.Item>
									<Checkbox.Root parent />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="fuji-apple" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="gala-apple" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="granny-smith-apple" />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { allValues, handleFormData } },
			);

			const [parentCheckbox, , , checkbox3] = screen.getAllByRole('checkbox');

			expect(parentCheckbox).toHaveAttribute('aria-checked', 'mixed');

			await user.click(checkbox3);

			expect(parentCheckbox).toHaveAttribute('aria-checked', 'true');

			const submit = screen.getByText('Submit');
			fireEvent.click(submit);
			expect(handleFormData).toHaveBeenCalledWith([
				'fuji-apple',
				'gala-apple',
				'granny-smith-apple',
			]);
		});

		it('appends the id attribute of the error to aria-describedby of individual checkboxes', async () => {
			await render(svelte`
				<Form errors={{ group: 'error' }}>
					<Field.Root name="group">
						<CheckboxGroup defaultValue={['one']}>
							<Field.Item>
								<Checkbox.Root value="one" />
								<Field.Description>Description</Field.Description>
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="two" />
							</Field.Item>
						</CheckboxGroup>
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);
			const error = screen.getByTestId('error');
			expect(error).not.toBe(null);

			const [checkbox1] = screen.getAllByRole('checkbox');
			expect(checkbox1.getAttribute('aria-describedby')).toContain(error.getAttribute('id'));
			expect(checkbox1.getAttribute('aria-describedby')).toContain(
				screen.getByText('Description').getAttribute('id'),
			);
		});
	});
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped tests above
// call it.
function renderToString(
	_component: unknown,
	_options?: unknown,
): { hydrate: () => void; container: HTMLElement } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
