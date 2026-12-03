// Ported from mui/base-ui packages/react/src/field/root/FieldRoot.test.tsx @ v1.9.0
// React's `onChange` on a text input is the DOM `input` event, so `fireEvent.change` is
// `fireEvent.input` here.
// Not ported (React-only, `React.Activity`): "preserves label association without looping when a
// control is unmounted and remounted", "preserves a non-native label association when a control is
// unmounted and remounted", "keeps an explicit control id while the subtree is hidden", "keeps the
// group label suppressed while its subtree is hidden". Also "captures the baseline only once in
// StrictMode" (React-only, `StrictMode`).
import { vi, expect, describe, it } from 'vitest';
import { Field, type FieldValidityState } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<Field.Root />', () => {
	const { render } = createRenderer();
	// StrictMode re-runs a newly mounted control's layout effect after the outgoing control's
	// cleanup, which hides id-handoff bugs that only show up in production.
	const { render: renderNonStrict } = createRenderer({ strict: false });

	describeConformance(Field.Root, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
	}));

	it('updates label association when replacing one control with another', async () => {
		await render(svelte`
			<script lang="ts">
				let showB = $state(false);
			</script>
			<Field.Root>
				<Field.Label>Label</Field.Label>
				{#if showB}
					<Field.Control id="control-b" />
				{:else}
					<Field.Control id="control-a" />
				{/if}
			</Field.Root>
			<button type="button" onclick={() => (showB = true)}>Toggle</button>
		`);

		const label = screen.getByText('Label');
		expect(label).toHaveAttribute('for', 'control-a');

		fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

		await waitFor(() => {
			expect(label).toHaveAttribute('for', 'control-b');
		});
	});

	it('drops a stale explicit id when an id-less control replaces the control that owned it', async () => {
		const { setProps } = await renderNonStrict(
			svelte`
				<script lang="ts">let { swapped } = $props();</script>
				<Field.Root>
					<Field.Label>Label</Field.Label>
					{#if swapped}
						<Field.Control data-testid="control" />
					{:else}
						<Field.Control id="control" data-testid="control" />
					{/if}
				</Field.Root>
			`,
			{ props: { swapped: false } },
		);

		const label = screen.getByText('Label');
		expect(label).toHaveAttribute('for', 'control');

		await setProps({ swapped: true });

		const control = screen.getByTestId('control');
		expect(control.id).not.toBe('control');
		expect(label).toHaveAttribute('for', control.id);
	});

	// Svelte: an outro keeps the outgoing control mounted, and registered, after the id-less
	// replacement has mounted. jsdom runs no outro, so the swap is never concurrent there.
	it.skipIf(isJSDOM)(
		'drops a stale explicit id when an id-less replacement mounts during the old control outro',
		async () => {
			const { setProps } = await renderNonStrict(
				svelte`
					<script lang="ts">
						import { fade } from 'svelte/transition';
						let { swapped } = $props();
					</script>
					<Field.Root>
						<Field.Label>Label</Field.Label>
						{#if swapped}
							<Field.Control data-testid="next" />
						{:else}
							<div out:fade={{ duration: 100 }}>
								<Field.Control id="control" data-testid="previous" />
							</div>
						{/if}
					</Field.Root>
				`,
				{ props: { swapped: false } },
			);

			const label = screen.getByText('Label');
			expect(label).toHaveAttribute('for', 'control');

			await setProps({ swapped: true });
			expect(screen.getByTestId('previous')).toBeInTheDocument();
			await waitFor(() => expect(screen.queryByTestId('previous')).toBe(null));

			const control = screen.getByTestId('next');
			expect(control.id).not.toBe('control');
			expect(label).toHaveAttribute('for', control.id);
		},
	);

	it('re-associates the label when a CheckboxGroup is replaced by another control', async () => {
		const { setProps } = await renderNonStrict(
			svelte`
				<script lang="ts">let { multi } = $props();</script>
				<Field.Root>
					<Field.Label>Answer</Field.Label>
					{#if multi}
						<CheckboxGroup allValues={['a']}>
							<Checkbox.Root value="a" />
						</CheckboxGroup>
					{:else}
						<Field.Control data-testid="control" />
					{/if}
				</Field.Root>
			`,
			{ props: { multi: true } },
		);

		// The group is named through `aria-labelledby`, so it suppresses `htmlFor` entirely.
		expect(screen.getByText('Answer')).not.toHaveAttribute('for');

		await setProps({ multi: false });

		expect(screen.getByText('Answer')).toHaveAttribute('for', screen.getByTestId('control').id);
	});

	it('updates label associations when the control id changes', async () => {
		await render(svelte`
			<script lang="ts">
				let controlId = $state('control-a');
			</script>
			<Field.Root>
				<Field.Label>Label</Field.Label>
				<Field.Control id={controlId} />
			</Field.Root>
			<button type="button" onclick={() => (controlId = 'control-b')}>Change</button>
		`);

		const label = screen.getByText('Label');

		expect(label).toHaveAttribute('for', 'control-a');

		fireEvent.click(screen.getByRole('button', { name: 'Change' }));

		await waitFor(() => {
			expect(label).toHaveAttribute('for', 'control-b');
		});
	});

	it('falls back to a generated id when the control id is removed', async () => {
		await render(svelte`
			<script lang="ts">
				let controlId = $state<string | undefined>('control-a');
			</script>
			<Field.Root>
				<Field.Label>Label</Field.Label>
				<Field.Control id={controlId} />
			</Field.Root>
			<button type="button" onclick={() => (controlId = undefined)}>Clear</button>
		`);

		const label = screen.getByText('Label');
		const control = screen.getByRole('textbox');

		expect(label).toHaveAttribute('for', 'control-a');
		expect(control).toHaveAttribute('id', 'control-a');

		fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

		const updatedId = screen.getByRole('textbox').id;

		expect(updatedId).not.toBe('');
		expect(updatedId).not.toBe('control-a');
		expect(label).toHaveAttribute('for', updatedId);
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('does not set `aria-labelledby` during SSR when Field.Label is absent', () => {
		renderToString(svelte`
			<Field.Root>
				<Select.Root>
					<Select.Trigger data-testid="trigger">
						<Select.Value placeholder="Pick one" />
					</Select.Trigger>
				</Select.Root>
			</Field.Root>
		`);

		expect(screen.getByTestId('trigger')).not.toHaveAttribute('aria-labelledby');
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('keeps `aria-labelledby` valid when toggling from Checkbox.Root to Select.Root after hydration', async () => {
		const { hydrate } = renderToString(svelte`
			<script lang="ts">
				let showSelect = $state(false);
			</script>
			<Field.Root>
				<Field.Label nativeLabel={false} render="div" data-testid="label">Label</Field.Label>
				{#if showSelect}
					<Select.Root>
						<Select.Trigger data-testid="trigger">
							<Select.Value placeholder="Pick one" />
						</Select.Trigger>
					</Select.Root>
				{:else}
					<Checkbox.Root data-testid="checkbox" />
				{/if}
			</Field.Root>
			<button type="button" onclick={() => (showSelect = !showSelect)}>Toggle</button>
		`);
		const label = screen.getByTestId('label');
		const checkbox = screen.getByTestId('checkbox');

		expect(label.id).not.toBe('');
		expect(checkbox).not.toHaveAttribute('aria-labelledby');

		hydrate();
		await waitFor(() => {
			expect(screen.getByTestId('checkbox')).toHaveAttribute('aria-labelledby', label.id);
		});
		fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

		const trigger = screen.getByTestId('trigger');
		expect(trigger).toHaveAttribute('aria-labelledby', label.id);

		fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));

		const checkboxAfterToggle = screen.getByTestId('checkbox');
		expect(checkboxAfterToggle).toHaveAttribute('aria-labelledby', label.id);
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('removes `aria-labelledby` when Field.Label is removed after hydration', async () => {
		const { hydrate } = renderToString(svelte`
			<script lang="ts">
				let showLabel = $state(true);
			</script>
			<Field.Root>
				{#if showLabel}
					<Field.Label nativeLabel={false} render="div" data-testid="label">Label</Field.Label>
				{/if}
				<Select.Root>
					<Select.Trigger data-testid="trigger">
						<Select.Value placeholder="Pick one" />
					</Select.Trigger>
				</Select.Root>
			</Field.Root>
			<button type="button" onclick={() => (showLabel = false)}>Remove Label</button>
		`);
		const label = screen.getByTestId('label');
		const trigger = screen.getByTestId('trigger');

		expect(trigger).not.toHaveAttribute('aria-labelledby');

		hydrate();
		await waitFor(() => {
			expect(screen.getByTestId('trigger')).toHaveAttribute('aria-labelledby', label.id);
		});
		fireEvent.click(screen.getByRole('button', { name: 'Remove Label' }));

		expect(screen.queryByTestId('label')).toBe(null);
		expect(screen.getByTestId('trigger')).not.toHaveAttribute('aria-labelledby');
	});

	describe('prop: disabled', () => {
		it('should add data-disabled style hook to all components', async () => {
			await render(svelte`
				<Field.Root data-testid="field" disabled>
					<Field.Control data-testid="control" />
					<Field.Label data-testid="label" />
					<Field.Description data-testid="message" />
				</Field.Root>
			`);

			const field = screen.getByTestId('field');
			const control = screen.getByTestId('control');
			const label = screen.getByTestId('label');
			const message = screen.getByTestId('message');

			expect(field).toHaveAttribute('data-disabled', '');
			expect(control).toHaveAttribute('data-disabled', '');
			expect(label).toHaveAttribute('data-disabled', '');
			expect(message).toHaveAttribute('data-disabled', '');
		});

		it('keeps an explicitly invalid field marked invalid while disabled', async () => {
			await render(svelte`
				<Field.Root data-testid="field" disabled invalid>
					<Field.Control data-testid="control" />
					<Field.Label data-testid="label" />
					<Field.Description data-testid="description" />
				</Field.Root>
			`);

			const field = screen.getByTestId('field');
			const control = screen.getByTestId('control');
			const label = screen.getByTestId('label');
			const description = screen.getByTestId('description');

			expect(field).toHaveAttribute('data-invalid', '');
			expect(control).toHaveAttribute('data-invalid', '');
			expect(label).toHaveAttribute('data-invalid', '');
			expect(description).toHaveAttribute('data-invalid', '');

			// It does not participate in native constraint validation.
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('keeps a disabled field with form errors marked invalid', async () => {
			await render(svelte`
				<Form errors={{ name: 'Server error' }}>
					<Field.Root name="name" disabled>
						<Field.Control data-testid="control" />
					</Field.Root>
				</Form>
			`);

			const control = screen.getByTestId('control');

			expect(control).toHaveAttribute('data-invalid', '');
			// It does not participate in native constraint validation.
			expect(control).not.toHaveAttribute('aria-invalid');
		});
	});

	describe('prop: validate', () => {
		it('when not in <Form> the function does not run by default', async () => {
			const validateSpy = vi.fn(() => 'error');
			await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Field.Root validate={validateSpy}>
						<Field.Control />
						<Field.Error />
					</Field.Root>
				`,
				{ props: { validateSpy } },
			);

			const control = screen.getByRole('textbox');
			const message = screen.queryByText('error');

			expect(message).toBe(null);

			fireEvent.focus(control);
			fireEvent.input(control, { target: { value: 'abc' } });
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(screen.queryByText('error')).toBe(null);

			fireEvent.blur(control);
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(screen.queryByText('error')).toBe(null);
		});

		it('runs after native validations', async () => {
			await render(svelte`
				<Form>
					<Field.Root validate={(val) => (val === 'ab' ? 'custom error' : null)}>
						<Field.Control required />
						<Field.Error match="valueMissing">value missing</Field.Error>
						<Field.Error match="customError" />
					</Field.Root>
					<button type="submit">submit</button>
				</Form>
			`);

			expect(screen.queryByText('value missing')).toBe(null);
			expect(screen.queryByText('custom error')).toBe(null);

			const input = screen.getByRole<HTMLInputElement>('textbox');

			// submit
			fireEvent.click(screen.getByText('submit'));
			expect(screen.queryByText('value missing')).not.toBe(null);
			expect(screen.queryByText('custom error')).toBe(null);

			fireEvent.focus(input);
			// revalidate
			fireEvent.input(input, { target: { value: 'ab' } });
			expect(screen.queryByText('value missing')).toBe(null);
			expect(screen.queryByText('custom error')).not.toBe(null);

			fireEvent.input(input, { target: { value: '' } });
			expect(screen.queryByText('value missing')).not.toBe(null);
			// expect(screen.queryByText('custom error')).toBe(null);
		});

		it.each([
			{ label: 'an empty array', validate: () => [] },
			{ label: 'an undefined', validate: () => undefined },
			{ label: 'an empty string', validate: () => '' },
			{ label: 'an array of empty strings', validate: () => ['', ''] },
		])('treats $label result as valid', async ({ validate }) => {
			const onSubmit = vi.fn((event: Event) => event.preventDefault());

			await render(
				svelte`
					<script lang="ts">let { onSubmit, validate } = $props();</script>
					<Form onsubmit={onSubmit}>
						<Field.Root name="field" validationMode="onChange" {validate}>
							<Field.Control data-testid="control" />
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { onSubmit, validate } },
			);

			const control = screen.getByTestId('control');

			fireEvent.input(control, { target: { value: 'abc' } });

			expect(control).not.toHaveAttribute('aria-invalid');
			expect(control).not.toHaveAttribute('data-invalid');
			expect(screen.queryByTestId('error')).toBe(null);
			expect(control).toHaveProperty('validationMessage', '');

			fireEvent.click(screen.getByText('submit'));

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		describe('async validation pending state', () => {
			it.each(['onSubmit', 'onChange', 'onBlur'] as const)(
				'publishes neutral validity while a validator is in flight in %s mode',
				async (validationMode) => {
					let resolveValidate: ((value: string | null) => void) | undefined;
					const validate = vi.fn(
						() =>
							new Promise<string | null>((resolve) => {
								resolveValidate = resolve;
							}),
					);

					await render(
						svelte`
							<script lang="ts">let { validationMode, validate } = $props();</script>
							<Form onsubmit={(event) => event.preventDefault()}>
								<Field.Root data-testid="root" name="username" {validationMode} {validate}>
									<Field.Control data-testid="control" />
									<Field.Error data-testid="error" />
								</Field.Root>
								<button type="submit">submit</button>
							</Form>
						`,
						{ props: { validationMode, validate } },
					);

					const root = screen.getByTestId('root');
					const control = screen.getByTestId('control');

					fireEvent.input(control, { target: { value: 'taken' } });
					// oxlint-disable-next-line vitest/no-conditional-in-test
					if (validationMode === 'onBlur') {
						fireEvent.blur(control);
					} else if (validationMode === 'onSubmit') {
						fireEvent.click(screen.getByText('submit'));
					}

					expect(validate).toHaveBeenCalledTimes(1);
					expect(root).not.toHaveAttribute('data-valid');
					expect(root).not.toHaveAttribute('data-invalid');
					expect(control).not.toHaveAttribute('aria-invalid');
					expect(screen.queryByTestId('error')).toBe(null);

					await act(async () => {
						resolveValidate?.('Username is taken');
						await flushMicrotasks();
					});

					expect(root).toHaveAttribute('data-invalid', '');
					expect(control).toHaveAttribute('aria-invalid', 'true');
					expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
				},
			);

			it.each(['onChange', 'onBlur'] as const)(
				'retires a previously valid result to neutral while revalidating in %s mode',
				async (validationMode) => {
					const resolvers: Array<(value: string | null) => void> = [];
					const validate = vi.fn(
						() =>
							new Promise<string | null>((resolve) => {
								resolvers.push(resolve);
							}),
					);

					await render(
						svelte`
							<script lang="ts">let { validationMode, validate } = $props();</script>
							<Field.Root data-testid="root" {validationMode} {validate}>
								<Field.Control data-testid="control" />
								<Field.Error data-testid="error" />
							</Field.Root>
						`,
						{ props: { validationMode, validate } },
					);

					const root = screen.getByTestId('root');
					const control = screen.getByTestId('control');

					fireEvent.input(control, { target: { value: 'good' } });
					// oxlint-disable-next-line vitest/no-conditional-in-test
					if (validationMode === 'onBlur') {
						fireEvent.blur(control);
					}

					await act(async () => {
						resolvers[0](null);
						await flushMicrotasks();
					});

					expect(root).toHaveAttribute('data-valid', '');

					// oxlint-disable-next-line vitest/no-conditional-in-test
					if (validationMode === 'onBlur') {
						fireEvent.focus(control);
						fireEvent.blur(control);
					} else {
						fireEvent.input(control, { target: { value: 'taken' } });
					}

					// A valid result never blocks submission, so it retires to neutral mid-flight.
					expect(root).not.toHaveAttribute('data-valid');
					expect(root).not.toHaveAttribute('data-invalid');

					await act(async () => {
						resolvers[1]('Username is taken');
						await flushMicrotasks();
					});

					expect(root).toHaveAttribute('data-invalid', '');
					expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
				},
			);

			it.each(['onChange', 'onBlur'] as const)(
				'keeps a previously resolved error while revalidating in %s mode',
				async (validationMode) => {
					const resolvers: Array<(value: string | null) => void> = [];
					const validate = vi.fn(
						() =>
							new Promise<string | null>((resolve) => {
								resolvers.push(resolve);
							}),
					);

					const onSubmit = vi.fn((event: Event) => event.preventDefault());

					await render(
						svelte`
							<script lang="ts">let { validationMode, validate, onSubmit } = $props();</script>
							<Form onsubmit={onSubmit}>
								<Field.Root data-testid="root" name="username" {validationMode} {validate}>
									<Field.Control data-testid="control" />
									<Field.Error data-testid="error" />
								</Field.Root>
								<button type="submit">submit</button>
							</Form>
						`,
						{ props: { validationMode, validate, onSubmit } },
					);

					const root = screen.getByTestId('root');
					const control = screen.getByTestId('control');

					fireEvent.input(control, { target: { value: 'taken' } });
					// oxlint-disable-next-line vitest/no-conditional-in-test
					if (validationMode === 'onBlur') {
						fireEvent.blur(control);
					}

					await act(async () => {
						resolvers[0]('Username is taken');
						await flushMicrotasks();
					});

					expect(root).toHaveAttribute('data-invalid', '');

					// A keystroke would optimistically clear the error through the revalidate path, so
					// re-trigger validation without changing the value.
					// oxlint-disable-next-line vitest/no-conditional-in-test
					if (validationMode === 'onBlur') {
						fireEvent.focus(control);
						fireEvent.blur(control);
					} else {
						fireEvent.input(control, { target: { value: 'taken2' } });
					}

					// The resolved error stays published mid-flight so it keeps blocking submission.
					expect(root).toHaveAttribute('data-invalid', '');
					expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');

					fireEvent.click(screen.getByText('submit'));

					expect(onSubmit).not.toHaveBeenCalled();

					await act(async () => {
						resolvers[resolvers.length - 1](null);
						await flushMicrotasks();
					});

					expect(root).not.toHaveAttribute('data-invalid');
					expect(screen.queryByTestId('error')).toBe(null);
				},
			);

			it('retires a stale native error to neutral once the constraint passes again', async () => {
				const onSubmit = vi.fn((event: Event) => event.preventDefault());
				const resolvers: Array<(value: string | null) => void> = [];
				const validate = vi.fn(
					() =>
						new Promise<string | null>((resolve) => {
							resolvers.push(resolve);
						}),
				);

				await render(
					svelte`
						<script lang="ts">let { validate, onSubmit } = $props();</script>
						<Form onsubmit={onSubmit}>
							<Field.Root data-testid="root" name="email" validationMode="onChange" {validate}>
								<Field.Control data-testid="control" type="email" />
								<Field.Error data-testid="error" />
							</Field.Root>
							<button type="submit">submit</button>
						</Form>
					`,
					{ props: { validate, onSubmit } },
				);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');

				fireEvent.input(control, { target: { value: 'nope' } });

				await act(async () => {
					resolvers[resolvers.length - 1](null);
					await flushMicrotasks();
				});

				expect(root).toHaveAttribute('data-invalid', '');

				fireEvent.input(control, { target: { value: 'name@example.com' } });

				// `nextState` already carries the fresh native verdict, so the previous native error must
				// not survive the pending window and keep blocking submission.
				expect(root).not.toHaveAttribute('data-invalid');
				expect(root).not.toHaveAttribute('data-valid');
				expect(screen.queryByTestId('error')).toBe(null);

				fireEvent.click(screen.getByText('submit'));

				expect(onSubmit).toHaveBeenCalledTimes(1);

				await act(async () => {
					resolvers[resolvers.length - 1](null);
					await flushMicrotasks();
				});

				expect(root).toHaveAttribute('data-valid', '');
			});

			it.each(['onSubmit', 'onChange', 'onBlur'] as const)(
				'keeps a native constraint failure published while the validator is in flight in %s mode',
				async (validationMode) => {
					const onSubmit = vi.fn((event: Event) => event.preventDefault());
					const validate = vi.fn(() => new Promise<string | null>(() => {}));

					await render(
						svelte`
							<script lang="ts">let { validationMode, validate, onSubmit } = $props();</script>
							<Form onsubmit={onSubmit}>
								<Field.Root data-testid="root" name="username" {validationMode} {validate}>
									<Field.Control data-testid="control" required />
									<Field.Error data-testid="error" />
								</Field.Root>
								<button type="submit">submit</button>
							</Form>
						`,
						{ props: { validationMode, validate, onSubmit } },
					);

					fireEvent.click(screen.getByText('submit'));

					// In `onBlur` mode a native failure short-circuits the validator, so nothing is in
					// flight and the failure is published by the regular end-of-commit path instead.
					expect(validate).toHaveBeenCalledTimes(validationMode === 'onBlur' ? 0 : 1);
					expect(onSubmit).not.toHaveBeenCalled();
					expect(screen.getByTestId('root')).toHaveAttribute('data-invalid', '');
					expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

					await flushMicrotasks();
				},
			);

			it('retires a resolved async error to neutral while revalidating in onSubmit mode', async () => {
				const onSubmit = vi.fn((event: Event) => event.preventDefault());
				const resolvers: Array<(value: string | null) => void> = [];
				const validate = vi.fn(
					() =>
						new Promise<string | null>((resolve) => {
							resolvers.push(resolve);
						}),
				);

				await render(
					svelte`
						<script lang="ts">let { validate, onSubmit } = $props();</script>
						<Form onsubmit={onSubmit}>
							<Field.Root data-testid="root" name="username" {validate}>
								<Field.Control data-testid="control" />
								<Field.Error data-testid="error" />
							</Field.Root>
							<button type="submit">submit</button>
						</Form>
					`,
					{ props: { validate, onSubmit } },
				);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');

				fireEvent.click(screen.getByText('submit'));

				await act(async () => {
					resolvers[0]('Username is taken');
					await flushMicrotasks();
				});

				expect(root).toHaveAttribute('data-invalid', '');

				fireEvent.click(screen.getByText('submit'));

				// An async result can't block submission in `onSubmit` mode, so the neutral state lets
				// the second submit through.
				expect(onSubmit).toHaveBeenCalledTimes(2);
				expect(root).not.toHaveAttribute('data-valid');
				expect(root).not.toHaveAttribute('data-invalid');
				expect(control).not.toHaveAttribute('aria-invalid');
				expect(screen.queryByTestId('error')).toBe(null);

				await act(async () => {
					resolvers[1](null);
					await flushMicrotasks();
				});

				expect(root).toHaveAttribute('data-valid', '');
				expect(screen.queryByTestId('error')).toBe(null);
			});
		});

		it('accepts synchronous and async validators with no return value', async () => {
			await render(svelte`
				<Field.Root data-testid="sync" validate={() => {}} />
				<Field.Root data-testid="async" validate={async () => {}} />
			`);

			expect(screen.getByTestId('sync')).toBeInTheDocument();
			expect(screen.getByTestId('async')).toBeInTheDocument();
		});

		it('should apply aria-invalid prop to control once validation finishes', async () => {
			await render(svelte`
				<Form>
					<Field.Root validate={() => 'error'}>
						<Field.Control />
						<Field.Error />
					</Field.Root>
					<button type="submit">submit</button>
				</Form>
			`);

			const control = screen.getByRole('textbox');
			expect(control).not.toHaveAttribute('aria-invalid');

			fireEvent.click(screen.getByText('submit'));
			expect(control).toHaveAttribute('aria-invalid', 'true');
		});

		it('receives all form values as the 2nd argument', async () => {
			const validateSpy = vi.fn();
			const onSubmit = vi.fn((event: Event) => event.preventDefault());

			await render(
				svelte`
					<script lang="ts">let { validateSpy, onSubmit } = $props();</script>
					<Form onsubmit={onSubmit}>
						<Field.Root name="checkbox">
							<Checkbox.Root defaultChecked />
						</Field.Root>

						<Field.Root name="checkbox-group">
							<CheckboxGroup defaultValue={['apple', 'banana']}>
								<Field.Item>
									<Checkbox.Root value="apple" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="banana" />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>

						<Field.Root name="input" validate={validateSpy}>
							<Field.Control data-testid="input" type="url" defaultValue="https://base-ui.com" />
						</Field.Root>

						<Field.Root name="number-field">
							<NumberField.Root defaultValue={13}>
								<NumberField.Input />
							</NumberField.Root>
						</Field.Root>

						<Field.Root name="radio-group">
							<RadioGroup defaultValue="cats">
								<Radio.Root value="cats" />
							</RadioGroup>
						</Field.Root>

						<Field.Root name="select">
							<Select.Root defaultValue="sans">
								<Select.Trigger />
								<Select.Portal>
									<Select.Positioner>
										<Select.Popup>
											<Select.Item value="sans" />
										</Select.Popup>
									</Select.Positioner>
								</Select.Portal>
							</Select.Root>
						</Field.Root>

						<Field.Root name="slider">
							<Slider.Root defaultValue={12}>
								<Slider.Control />
							</Slider.Root>
						</Field.Root>

						<Field.Root name="range-slider">
							<Slider.Root defaultValue={[25, 70]}>
								<Slider.Control />
							</Slider.Root>
						</Field.Root>

						<Field.Root name="switch">
							<Switch.Root defaultChecked={false} />
						</Field.Root>

						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { validateSpy, onSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0][1]).toEqual({
				checkbox: true,
				'checkbox-group': ['apple', 'banana'],
				input: 'https://base-ui.com',
				'number-field': 13,
				'radio-group': 'cats',
				select: 'sans',
				slider: 12,
				'range-slider': [25, 70],
				switch: false,
			});
			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it('unmounted fields are excluded from the validate fn', async () => {
			const validateSpy = vi.fn();
			const onSubmit = vi.fn((event: Event) => event.preventDefault());
			await render(
				svelte`
					<script lang="ts">
						let { validateSpy, onSubmit } = $props();
						let checked = $state(true);
					</script>
					<Form onsubmit={onSubmit}>
						<input type="checkbox" {checked} onchange={() => (checked = !checked)} />
						{#if checked}
							<Field.Root name="input1">
								<Field.Control defaultValue="one" />
							</Field.Root>
						{/if}
						<Field.Root name="input2" validate={validateSpy}>
							<Field.Control defaultValue="two" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { validateSpy, onSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(validateSpy.mock.calls[0][1]).toEqual({
				input1: 'one',
				input2: 'two',
			});

			fireEvent.click(screen.getByRole('checkbox'));
			fireEvent.click(screen.getByText('submit'));

			expect(validateSpy.mock.calls.length).toBe(2);
			expect(validateSpy.mock.lastCall?.[1]).toEqual({
				input2: 'two',
			});
			expect(onSubmit).toHaveBeenCalledTimes(2);
		});

		it('submits the replacement control value when swapping field-aware controls', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let showSlider = $state(false);
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root name="value">
							{#if showSlider}
								<Slider.Root defaultValue={12}>
									<Slider.Control />
								</Slider.Root>
							{:else}
								<Select.Root defaultValue="sans">
									<Select.Trigger />
									<Select.Portal>
										<Select.Positioner>
											<Select.Popup>
												<Select.Item value="sans" />
											</Select.Popup>
										</Select.Positioner>
									</Select.Portal>
								</Select.Root>
							{/if}
						</Field.Root>
						<button type="button" onclick={() => (showSlider = true)}>Toggle</button>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ value: 'sans' });

			fireEvent.click(screen.getByText('Toggle'));
			fireEvent.click(screen.getByText('submit'));

			expect(handleSubmit).toHaveBeenCalledTimes(2);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ value: 12 });
		});

		it('excludes registration-gated controls from onFormSubmit when their field name is removed', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let name = $state<string | undefined>('fruits');
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root {name}>
							<CheckboxGroup defaultValue={['apple']}>
								<Field.Item>
									<Checkbox.Root value="apple" />
								</Field.Item>
								<Field.Item>
									<Checkbox.Root value="banana" />
								</Field.Item>
							</CheckboxGroup>
						</Field.Root>
						<button type="button" onclick={() => (name = undefined)}>Clear name</button>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(handleSubmit).toHaveBeenCalledTimes(1);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ fruits: ['apple'] });

			fireEvent.click(screen.getByText('Clear name'));
			fireEvent.click(screen.getByText('submit'));

			expect(handleSubmit).toHaveBeenCalledTimes(2);
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});

		it('uses the Field.Control name for form submission and form validation values', async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((_value: unknown, _formValues: Record<string, unknown>) => null);

			await render(
				svelte`
					<script lang="ts">let { handleSubmit, validate } = $props();</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root>
							<Field.Control name="email" defaultValue="one@example.com" />
						</Field.Root>
						<Field.Root name="confirmEmail" {validate}>
							<Field.Control defaultValue="one@example.com" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { handleSubmit, validate } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(validate.mock.lastCall?.[1]).toEqual({
				email: 'one@example.com',
				confirmEmail: 'one@example.com',
			});
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({
				email: 'one@example.com',
				confirmEmail: 'one@example.com',
			});
		});

		it('updates the Field.Control name fallback when the name changes', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let name = $state<string | undefined>('email');
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root>
							<Field.Control {name} defaultValue="one@example.com" />
						</Field.Root>
						<button type="button" onclick={() => (name = 'alternateEmail')}>Change name</button>
						<button type="button" onclick={() => (name = undefined)}>Clear name</button>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ email: 'one@example.com' });

			fireEvent.click(screen.getByText('Change name'));
			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({
				alternateEmail: 'one@example.com',
			});

			fireEvent.click(screen.getByText('Clear name'));
			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});

		it('uses the Field.Control name fallback when the Field.Root name is removed', async () => {
			await render(svelte`
				<script lang="ts">
					let rootName = $state<string | undefined>('rootEmail');
				</script>
				<Form errors={{ email: 'Email is already taken' }}>
					<Field.Root name={rootName}>
						<Field.Control name="email" />
						<Field.Error data-testid="default-error" />
					</Field.Root>
					<button type="button" onclick={() => (rootName = undefined)}>Clear root name</button>
				</Form>
			`);

			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
			expect(screen.queryByTestId('default-error')).toBe(null);

			fireEvent.click(screen.getByText('Clear root name'));

			expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('default-error')).toHaveTextContent('Email is already taken');
		});

		it('updates field-aware control name fallbacks when the name changes', async () => {
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleSubmit } = $props();
						let name = $state<string | undefined>('quantity');
					</script>
					<Form onFormSubmit={handleSubmit}>
						<Field.Root>
							<NumberField.Root {name} defaultValue={13}>
								<NumberField.Input />
							</NumberField.Root>
						</Field.Root>
						<button type="button" onclick={() => (name = 'amount')}>Change name</button>
						<button type="button" onclick={() => (name = undefined)}>Clear name</button>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { handleSubmit } },
			);

			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ quantity: 13 });

			fireEvent.click(screen.getByText('Change name'));
			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({ amount: 13 });

			fireEvent.click(screen.getByText('Clear name'));
			fireEvent.click(screen.getByText('submit'));
			expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
		});
	});

	describe('prop: validationMode', () => {
		describe('onSubmit', () => {
			it('should validate the field on submit', async () => {
				await render(svelte`
					<Form>
						<Field.Root validate={() => 'error'}>
							<Field.Control />
							<Field.Error />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`);

				const message = screen.queryByText('error');

				expect(message).toBe(null);

				fireEvent.click(screen.getByText('submit'));

				expect(screen.queryByText('error')).not.toBe(null);
			});

			it('revalidates on change', async () => {
				await render(svelte`
					<Form>
						<Field.Root>
							<Field.Control type="url" required defaultValue="" />
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`);

				const control = screen.getByRole<HTMLInputElement>('textbox');

				expect(screen.queryByTestId('error')).toBe(null);

				fireEvent.click(screen.getByText('submit'));
				expect(screen.queryByTestId('error')).not.toBe(null);

				fireEvent.input(control, { target: { value: 'http://example' } });
				expect(screen.queryByTestId('error')).toBe(null);
			});
		});

		describe('onChange', () => {
			it('validates the field on change', async () => {
				await render(svelte`
					<Field.Root
						validationMode="onChange"
						validate={(value) => {
							const str = value as string;
							return str.length < 3 ? 'error' : null;
						}}
					>
						<Field.Control />
						<Field.Error />
					</Field.Root>
				`);

				const control = screen.getByRole<HTMLInputElement>('textbox');
				const message = screen.queryByText('error');

				expect(message).toBe(null);

				fireEvent.input(control, { target: { value: 't' } });

				expect(control).toHaveAttribute('data-invalid', '');
				expect(control).toHaveAttribute('aria-invalid', 'true');
			});
		});

		describe('onBlur', () => {
			it('validates the field on blur', async () => {
				await render(svelte`
					<Field.Root
						validationMode="onBlur"
						validate={(value) => {
							const str = value as string;
							return str.length < 3 ? 'error' : null;
						}}
					>
						<Field.Control />
						<Field.Error />
					</Field.Root>
				`);

				const control = screen.getByRole<HTMLInputElement>('textbox');
				const message = screen.queryByText('error');

				expect(message).toBe(null);

				fireEvent.input(control, { target: { value: 't' } });

				expect(control).not.toHaveAttribute('data-invalid');

				fireEvent.blur(control);

				expect(control).toHaveAttribute('data-invalid', '');
				expect(control).toHaveAttribute('aria-invalid', 'true');
			});

			it('should not mark invalid if `valueMissing` is the only error and not yet dirtied', async () => {
				await render(svelte`
					<Field.Root validationMode="onBlur">
						<Field.Control data-testid="control" required />
					</Field.Root>
				`);

				const control = screen.getByTestId('control');

				fireEvent.focus(control);
				fireEvent.blur(control);

				expect(control).not.toHaveAttribute('data-invalid');
				expect(control).not.toHaveAttribute('aria-invalid');
			});

			it('does not publish errors while `valueMissing` is suppressed', async () => {
				const latest: { validity: FieldValidityState | null } = { validity: null };
				const capture = (validity: FieldValidityState) => {
					latest.validity = validity;
					return '';
				};

				await render(
					svelte`
						<script lang="ts">let { capture } = $props();</script>
						<Field.Root validationMode="onBlur">
							<Field.Control data-testid="control" required />
							<Field.Validity>
								{#snippet children(validity)}{capture(validity)}{/snippet}
							</Field.Validity>
						</Field.Root>
					`,
					{ props: { capture } },
				);

				const control = screen.getByTestId('control');

				fireEvent.focus(control);
				fireEvent.blur(control);

				expect(latest.validity!.validity.valid).toBe(true);
				expect(latest.validity!.errors).toEqual([]);
				expect(latest.validity!.error).toBe('');
			});

			it('should mark invalid if `valueMissing` is the only error and dirtied', async () => {
				await render(svelte`
					<Field.Root validationMode="onBlur">
						<Field.Control data-testid="control" required />
					</Field.Root>
				`);

				const control = screen.getByTestId('control');

				fireEvent.focus(control);
				fireEvent.input(control, { target: { value: 'a' } });
				fireEvent.input(control, { target: { value: '' } });
				fireEvent.blur(control);

				expect(control).toHaveAttribute('data-invalid', '');
				expect(control).toHaveAttribute('aria-invalid', 'true');
			});

			it('supports async validation', async () => {
				await render(svelte`
					<Field.Root validationMode="onBlur" validate={() => Promise.resolve('error')}>
						<Field.Control />
						<Field.Error />
					</Field.Root>
				`);

				const control = screen.getByRole('textbox');
				const message = screen.queryByText('error');

				expect(message).toBe(null);

				fireEvent.focus(control);
				fireEvent.blur(control);

				await flushMicrotasks();

				await waitFor(() => {
					expect(screen.queryByText('error')).not.toBe(null);
				});
			});

			it('ignores stale async validation results', async () => {
				const resolvers: Record<string, (value: string | null) => void> = {};
				const validate = vi.fn((value) => {
					return new Promise<string | null>((resolve) => {
						resolvers[value as string] = resolve;
					});
				});

				await render(
					svelte`
						<script lang="ts">let { validate } = $props();</script>
						<Field.Root validationMode="onChange" {validate}>
							<Field.Control />
							<Field.Error />
						</Field.Root>
					`,
					{ props: { validate } },
				);

				const control = screen.getByRole<HTMLInputElement>('textbox');

				fireEvent.input(control, { target: { value: 'old' } });
				fireEvent.input(control, { target: { value: 'new' } });

				await act(async () => {
					resolvers.new(null);
					await flushMicrotasks();
				});

				expect(screen.queryByText('old error')).toBe(null);
				expect(control).not.toHaveAttribute('aria-invalid');

				await act(async () => {
					resolvers.old('old error');
					await flushMicrotasks();
				});

				expect(screen.queryByText('old error')).toBe(null);
				expect(control).not.toHaveAttribute('aria-invalid');
			});

			it('should apply [data-field] style hooks to field components', async () => {
				await render(svelte`
					<Field.Root validationMode="onBlur">
						<Field.Label data-testid="label">Label</Field.Label>
						<Field.Description data-testid="description">Description</Field.Description>
						<Field.Error data-testid="error" />
						<Field.Control data-testid="control" required />
					</Field.Root>
				`);

				const control = screen.getByTestId<HTMLInputElement>('control');
				const label = screen.getByTestId('label');
				const description = screen.getByTestId('description');
				let error = screen.queryByTestId('error');

				expect(control).not.toHaveAttribute('data-valid');
				expect(label).not.toHaveAttribute('data-valid');
				expect(description).not.toHaveAttribute('data-valid');
				expect(error).toBe(null);

				fireEvent.focus(control);
				fireEvent.input(control, { target: { value: 'a' } });
				fireEvent.input(control, { target: { value: '' } });
				fireEvent.blur(control);

				error = screen.getByTestId('error');

				expect(control).toHaveAttribute('data-invalid', '');
				expect(label).toHaveAttribute('data-invalid', '');
				expect(description).toHaveAttribute('data-invalid', '');
				expect(error).toHaveAttribute('data-invalid', '');

				await act(() => {
					control.value = 'value';
					control.focus();
					control.blur();
				});

				error = screen.queryByTestId('error');

				expect(control).toHaveAttribute('data-valid', '');
				expect(label).toHaveAttribute('data-valid', '');
				expect(description).toHaveAttribute('data-valid', '');
				expect(error).toBe(null);
			});

			describe('revalidation', () => {
				it('revalidates on change for `valueMissing`', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control required />
							<Field.Error />
						</Field.Root>
					`);

					const control = screen.getByRole('textbox');
					const message = screen.queryByText('error');

					expect(message).toBe(null);

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 't' } });
					fireEvent.blur(control);

					expect(control).not.toHaveAttribute('aria-invalid', 'true');

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: '' } });
					fireEvent.blur(control);

					expect(control).toHaveAttribute('aria-invalid');
				});

				it('handles both `required` and `typeMismatch`', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control type="email" required />
							<Field.Error data-testid="error" />
						</Field.Root>
					`);

					const control = screen.getByRole('textbox');
					const message = screen.queryByTestId('error');

					expect(message).toBe(null);

					fireEvent.focus(control);
					fireEvent.blur(control);

					expect(control).not.toHaveAttribute('aria-invalid');

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 'tt' } });
					fireEvent.blur(control);

					expect(control).toHaveAttribute('aria-invalid', 'true');

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: '' } });
					fireEvent.blur(control);

					expect(control).toHaveAttribute('aria-invalid', 'true');

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 'email@email.com' } });
					fireEvent.blur(control);

					expect(control).not.toHaveAttribute('aria-invalid');
				});

				it('revalidates on change when clearing a type mismatch leaves only `valueMissing`', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control type="email" required data-testid="control" />
							<Field.Error match="typeMismatch" data-testid="type-error">
								Invalid email
							</Field.Error>
							<Field.Error match="valueMissing" data-testid="required-error">
								Required
							</Field.Error>
						</Field.Root>
					`);

					const control = screen.getByTestId('control');

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 'invalid' } });
					fireEvent.blur(control);

					expect(screen.getByTestId('type-error')).not.toBe(null);
					expect(screen.queryByTestId('required-error')).toBe(null);

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: '' } });

					expect(screen.queryByTestId('type-error')).toBe(null);
					expect(screen.getByTestId('required-error')).not.toBe(null);
				});

				it('clears valueMissing on change but defers other native errors like typeMismatch until blur when both are active', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control type="email" required data-testid="control" />
							<Field.Error data-testid="error" />
						</Field.Root>
					`);

					const control = screen.getByTestId('control');

					fireEvent.focus(control);
					fireEvent.blur(control);
					expect(control).not.toHaveAttribute('aria-invalid', 'true');
					expect(screen.queryByTestId('error')).toBe(null);

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 'a' } });
					fireEvent.input(control, { target: { value: '' } });
					fireEvent.blur(control);

					expect(control).toHaveAttribute('aria-invalid', 'true');
					expect(screen.getByTestId('error')).not.toBe(null);

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 't' } });

					// The field becomes temporarily valid because only 'valueMissing' is checked for immediate clearing.
					// Other errors like 'typeMismatch' are deferred to the next blur/submit.
					expect(control).not.toHaveAttribute('aria-invalid', 'true');
					expect(screen.queryByTestId('error')).toBe(null);

					fireEvent.blur(control);

					expect(control).toHaveAttribute('aria-invalid', 'true');
					expect(screen.getByTestId('error')).not.toBe(null);
					expect(screen.getByTestId('error').textContent).not.toBe('');

					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 'test@example.com' } });

					expect(control).not.toHaveAttribute('aria-invalid', 'true');
					expect(screen.queryByTestId('error')).toBe(null);

					fireEvent.blur(control);

					expect(control).not.toHaveAttribute('aria-invalid', 'true');
					expect(screen.queryByTestId('error')).toBe(null);
				});
			});

			describe('computed validity state', () => {
				it('should not mark field as invalid for valueMissing if not dirty', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control data-testid="control" required />
						</Field.Root>
					`);

					const control = screen.getByTestId('control');

					fireEvent.focus(control);
					fireEvent.blur(control);

					expect(control).not.toHaveAttribute('data-invalid');
					expect(control).not.toHaveAttribute('aria-invalid');
				});

				it('should mark field as invalid for valueMissing if dirty', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control data-testid="control" required />
						</Field.Root>
					`);

					const control = screen.getByTestId('control');

					// Mark as touched and dirtied
					fireEvent.focus(control);
					fireEvent.input(control, { target: { value: 'a' } });
					fireEvent.input(control, { target: { value: '' } });
					fireEvent.blur(control);

					// valueMissing is true, and markedDirtyRef is true, so valid should be false
					expect(control).toHaveAttribute('data-invalid', '');
					expect(control).toHaveAttribute('aria-invalid', 'true');
				});

				it('should mark field as invalid for other errors (e.g., typeMismatch) even if not dirty', async () => {
					await render(svelte`
						<Field.Root validationMode="onBlur">
							<Field.Control data-testid="control" type="email" defaultValue="not_an_email@" />
						</Field.Root>
					`);

					const control = screen.getByTestId('control');

					// Mark as touched but not dirty
					fireEvent.focus(control);
					fireEvent.blur(control);

					// typeMismatch is true, so valid should be false regardless of dirty state
					expect(control).toHaveAttribute('data-invalid', '');
					expect(control).toHaveAttribute('aria-invalid', 'true');
				});
			});
		});
	});

	describe('prop: validateDebounceTime', () => {
		const { clock, render: renderFakeTimers } = createRenderer();

		clock.withFakeTimers();

		it('should debounce validation', async () => {
			await renderFakeTimers(svelte`
				<Field.Root
					validationDebounceTime={100}
					validationMode="onChange"
					validate={(value) => {
						const str = value as string;
						return str.length < 3 ? 'error' : null;
					}}
				>
					<Field.Control />
					<Field.Error />
				</Field.Root>
			`);

			const control = screen.getByRole<HTMLInputElement>('textbox');
			const message = screen.queryByText('error');

			expect(message).toBe(null);

			fireEvent.input(control, { target: { value: 't' } });

			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(99);

			fireEvent.input(control, { target: { value: 'te' } });

			await clock.tick(99);

			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(1);

			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(screen.queryByText('error')).not.toBe(null);
		});

		it('should debounce validation for field-aware controls', async () => {
			const validate = vi.fn((value: unknown) => (value ? 'error' : null));

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { validate } = $props();</script>
					<Field.Root validationDebounceTime={100} validationMode="onChange" {validate}>
						<Checkbox.Root />
						<Field.Error />
					</Field.Root>
				`,
				{ props: { validate } },
			);

			const control = screen.getByRole('checkbox');

			fireEvent.click(control);

			expect(validate).not.toHaveBeenCalled();
			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(99);

			expect(validate).not.toHaveBeenCalled();
			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(1);

			expect(validate).toHaveBeenCalledTimes(1);
			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(screen.queryByText('error')).not.toBe(null);
		});

		it('should debounce validation for radio groups', async () => {
			const validate = vi.fn((value: unknown) => (value === 'b' ? 'error' : null));

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { validate } = $props();</script>
					<Field.Root validationDebounceTime={100} validationMode="onChange" {validate}>
						<RadioGroup>
							<Radio.Root value="a" data-testid="item-a" />
							<Radio.Root value="b" data-testid="item-b" />
						</RadioGroup>
						<Field.Error />
					</Field.Root>
				`,
				{ props: { validate } },
			);

			const control = screen.getByRole('radiogroup');

			fireEvent.click(screen.getByTestId('item-b'));

			expect(validate).not.toHaveBeenCalled();
			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(99);

			expect(validate).not.toHaveBeenCalled();
			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(1);

			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe('b');
			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(screen.queryByText('error')).not.toBe(null);
		});

		it('drops a pending debounced validation when the control unmounts', async () => {
			const validate = vi.fn(() => 'error');

			await renderFakeTimers(
				svelte`
					<script lang="ts">
						let { validate } = $props();
						let mounted = $state(true);
					</script>
					<div>
						<Field.Root
							data-testid="root"
							validationDebounceTime={100}
							validationMode="onChange"
							{validate}
						>
							{#if mounted}
								<Field.Control data-testid="control" />
							{/if}
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="button" onclick={() => (mounted = false)}>unmount</button>
					</div>
				`,
				{ props: { validate } },
			);

			fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });

			await clock.tick(99);

			fireEvent.click(screen.getByText('unmount'));

			await clock.tick(100);

			expect(validate).not.toHaveBeenCalled();
			expect(screen.queryByTestId('error')).toBe(null);
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
		});

		it('ignores async validation results superseded during debounce', async () => {
			const resolvers: Record<string, (value: string | null) => void> = {};
			const validate = vi.fn((value: unknown) => {
				return new Promise<string | null>((resolve) => {
					resolvers[value as string] = resolve;
				});
			});

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { validate } = $props();</script>
					<Field.Root validationDebounceTime={100} validationMode="onChange" {validate}>
						<Field.Control />
						<Field.Error />
					</Field.Root>
				`,
				{ props: { validate } },
			);

			const control = screen.getByRole<HTMLInputElement>('textbox');

			fireEvent.input(control, { target: { value: 'old' } });
			await clock.tick(100);

			expect(validate.mock.lastCall?.[0]).toBe('old');

			fireEvent.input(control, { target: { value: 'new' } });

			await act(async () => {
				resolvers.old!('old error');
				await flushMicrotasks();
			});

			expect(screen.queryByText('old error')).toBe(null);
			expect(control).not.toHaveAttribute('aria-invalid');

			await clock.tick(100);

			await act(async () => {
				resolvers.new!(null);
				await flushMicrotasks();
			});

			expect(validate.mock.lastCall?.[0]).toBe('new');
			expect(screen.queryByText('old error')).toBe(null);
			expect(control).not.toHaveAttribute('aria-invalid');
		});

		it('drops an in-flight async validation when the control unmounts', async () => {
			let resolveValidate: ((value: string | null) => void) | undefined;
			const validate = vi.fn(
				() =>
					new Promise<string | null>((resolve) => {
						resolveValidate = resolve;
					}),
			);

			await render(
				svelte`
					<script lang="ts">
						let { validate } = $props();
						let mounted = $state(true);
					</script>
					<div>
						<Field.Root data-testid="root" validationMode="onChange" {validate}>
							{#if mounted}
								<Field.Control data-testid="control" />
							{/if}
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="button" onclick={() => (mounted = false)}>unmount</button>
					</div>
				`,
				{ props: { validate } },
			);

			fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });
			expect(validate).toHaveBeenCalledTimes(1);

			fireEvent.click(screen.getByText('unmount'));

			await act(async () => {
				resolveValidate?.('error');
				await flushMicrotasks();
			});

			expect(screen.queryByTestId('error')).toBe(null);
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
		});

		it('keeps the published error when async validation rejects', async () => {
			const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			let commit: ((value: unknown) => Promise<void>) | undefined;

			const ReadCommit = svelte`
				<script lang="ts">
					import { useFieldRootContext } from '../../../src/base/react/internals/field-root-context/FieldRootContext.svelte.js';
					let { onCommit } = $props();
					// svelte-ignore state_referenced_locally
					onCommit(useFieldRootContext().validation.commit);
				</script>
			`;

			let calls = 0;
			const validate = async () => {
				calls += 1;
				// oxlint-disable-next-line vitest/no-conditional-in-test
				if (calls === 2) {
					throw new Error('network');
				}
				return 'Username is taken';
			};

			await render(
				svelte`
					<script lang="ts">let { validate, onSubmit, ReadCommit, onCommit } = $props();</script>
					<Form onsubmit={onSubmit}>
						<Field.Root name="username" validationMode="onBlur" {validate}>
							<Field.Control data-testid="control" />
							<Field.Error data-testid="error" />
							<ReadCommit {onCommit} />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{
					props: {
						validate,
						onSubmit,
						ReadCommit,
						onCommit: (fn: typeof commit) => {
							commit = fn;
						},
					},
				},
			);

			const control = screen.getByTestId('control');

			fireEvent.focus(control);
			fireEvent.input(control, { target: { value: 'taken' } });
			fireEvent.blur(control);
			await flushMicrotasks();

			expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');

			await expect(commit?.('taken')).rejects.toThrow('network');

			expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
			expect(control).toHaveAttribute('aria-invalid', 'true');

			fireEvent.click(screen.getByText('submit'));
			await flushMicrotasks();

			expect(onSubmit).not.toHaveBeenCalled();
		});

		it('drops a pending validation when another field-aware control takes ownership', async () => {
			const validate = vi.fn(() => 'error');

			await renderFakeTimers(
				svelte`
					<script lang="ts">
						let { validate } = $props();
						let showSwitch = $state(false);
					</script>
					<div>
						<Field.Root
							data-testid="root"
							validationDebounceTime={100}
							validationMode="onChange"
							{validate}
						>
							<Field.Control data-testid="control" />
							{#if showSwitch}
								<Switch.Root />
							{/if}
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="button" onclick={() => (showSwitch = true)}>add switch</button>
					</div>
				`,
				{ props: { validate } },
			);

			fireEvent.change(screen.getByTestId('control'), { target: { value: 'abc' } });

			await clock.tick(99);

			fireEvent.click(screen.getByText('add switch'));
			await flushMicrotasks();

			await clock.tick(100);

			expect(validate).not.toHaveBeenCalled();
			expect(screen.queryByTestId('error')).toBe(null);
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
		});

		it('keeps a pending debounce armed across the first registration', async () => {
			const validate = vi.fn(() => 'error');

			await renderFakeTimers(
				svelte`
					<script lang="ts">let { validate } = $props();</script>
					<Field.Root
						data-testid="root"
						validationDebounceTime={100}
						validationMode="onChange"
						{validate}
					>
						<Field.Control data-testid="control" />
						<Field.Error data-testid="error" />
					</Field.Root>
				`,
				{ props: { validate } },
			);

			fireEvent.input(screen.getByTestId('control'), { target: { value: 'abc' } });

			await clock.tick(100);

			expect(validate).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId('error')).toHaveTextContent('error');
		});
	});

	describe('custom validity ownership', () => {
		it('keeps a message set outside the field when submitting', async () => {
			const onFormSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onFormSubmit } = $props();</script>
					<Form {onFormSubmit}>
						<Field.Root name="external">
							<Field.Control data-testid="control" />
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { onFormSubmit } },
			);

			const control = screen.getByTestId<HTMLInputElement>('control');
			control.setCustomValidity('external error');

			fireEvent.click(screen.getByText('submit'));

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(control.validationMessage).toBe('external error');
			expect(screen.getByTestId('error')).toHaveTextContent('external error');
		});

		it('keeps a message set outside the field when validating on change', async () => {
			await render(svelte`
				<Field.Root validationMode="onChange">
					<Field.Control data-testid="control" />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');
			control.setCustomValidity('external error');

			fireEvent.input(control, { target: { value: 'abc' } });

			expect(control.validationMessage).toBe('external error');
			expect(control).toHaveAttribute('data-invalid', '');
			expect(screen.getByTestId('error')).toHaveTextContent('external error');
		});

		it('keeps a message set outside the field when revalidating on change', async () => {
			await render(svelte`
				<Field.Root validationMode="onBlur">
					<Field.Control data-testid="control" required />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');

			fireEvent.focus(control);
			fireEvent.input(control, { target: { value: 'a' } });
			fireEvent.input(control, { target: { value: '' } });
			fireEvent.blur(control);
			expect(control).toHaveAttribute('data-invalid', '');

			control.setCustomValidity('external error');
			fireEvent.input(control, { target: { value: 'abc' } });

			expect(control.validationMessage).toBe('external error');
			expect(control).toHaveAttribute('data-invalid', '');
			expect(screen.getByTestId('error')).toHaveTextContent('external error');
		});

		it('keeps other native errors deferred while a message set outside the field survives', async () => {
			const handleValidity = vi.fn();
			await render(
				svelte`
					<script lang="ts">let { handleValidity } = $props();</script>
					<Field.Root name="field" validationMode="onBlur">
						<Field.Control type="email" required />
						<Field.Error match="typeMismatch" data-testid="type-mismatch">invalid email</Field.Error>
						<Field.Validity>
							{#snippet children(state)}{handleValidity(state)}{/snippet}
						</Field.Validity>
					</Field.Root>
				`,
				{ props: { handleValidity } },
			);

			const control = screen.getByRole<HTMLInputElement>('textbox');

			fireEvent.focus(control);
			fireEvent.input(control, { target: { value: 'a' } });
			fireEvent.input(control, { target: { value: '' } });
			fireEvent.blur(control);
			expect(control).toHaveAttribute('data-invalid', '');

			control.setCustomValidity('external error');
			fireEvent.input(control, { target: { value: 'abc' } });

			expect(screen.queryByTestId('type-mismatch')).toBe(null);
			expect(handleValidity.mock.lastCall?.[0].validity.typeMismatch).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].validity.valid).toBe(false);
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(['external error']);
		});

		it('clears the message it set itself', async () => {
			await render(svelte`
				<Field.Root
					validationMode="onChange"
					validate={(value) => (value === 'bad' ? 'custom error\r\nmore' : null)}
				>
					<Field.Control data-testid="control" />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');

			fireEvent.input(control, { target: { value: 'bad' } });

			expect(control.validationMessage).toBe('custom error\nmore');

			fireEvent.input(control, { target: { value: 'good' } });

			expect(control.validationMessage).toBe('');
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('restores a message its own one displaced', async () => {
			await render(svelte`
				<Field.Root
					validationMode="onChange"
					validate={(value) => (value === 'bad' ? 'custom error' : null)}
				>
					<Field.Control data-testid="control" />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');
			control.setCustomValidity('external error');

			fireEvent.input(control, { target: { value: 'bad' } });

			expect(control.validationMessage).toBe('custom error');

			fireEvent.input(control, { target: { value: 'good' } });

			expect(control.validationMessage).toBe('external error');
			expect(screen.getByTestId('error')).toHaveTextContent('external error');
		});

		it('does not restore a message that was withdrawn while its own one was installed', async () => {
			await render(svelte`
				<Field.Root
					validationMode="onChange"
					validate={(value) => (value === 'bad' ? 'custom error' : null)}
				>
					<Field.Control data-testid="control" />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');
			control.setCustomValidity('external error');

			fireEvent.input(control, { target: { value: 'bad' } });

			expect(control.validationMessage).toBe('custom error');

			control.setCustomValidity('');

			fireEvent.input(control, { target: { value: 'good' } });

			expect(control.validationMessage).toBe('');
			expect(screen.queryByTestId('error')).toBe(null);
		});

		it('clears its own message on an input that became disabled', async () => {
			await render(svelte`
				<script lang="ts">
					const actionsRef: { current: { validate: () => void } | null } = { current: null };
					let disabled = $state(false);
					let failing = $state(true);
				</script>
				<div>
					<Field.Root {actionsRef} validate={() => (failing ? 'custom error' : null)}>
						<Field.Control data-testid="control" {disabled} />
					</Field.Root>
					<button type="button" onclick={() => actionsRef.current?.validate()}>validate</button>
					<button type="button" onclick={() => (disabled = !disabled)}>toggle disabled</button>
					<button type="button" onclick={() => (failing = false)}>pass</button>
				</div>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');

			fireEvent.click(screen.getByText('validate'));

			expect(control.validationMessage).toBe('custom error');

			fireEvent.click(screen.getByText('toggle disabled'));
			fireEvent.click(screen.getByText('pass'));
			fireEvent.click(screen.getByText('validate'));
			fireEvent.click(screen.getByText('toggle disabled'));

			expect(control.validationMessage).toBe('');
		});

		it('does not adopt a native message as the message it displaced', async () => {
			await render(svelte`
				<Field.Root
					validationMode="onChange"
					validate={(value) => (value === 'bad' ? 'custom error' : null)}
				>
					<Field.Control data-testid="control" type="email" />
				</Field.Root>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');

			fireEvent.input(control, { target: { value: 'bad' } });
			expect(control.validationMessage).toBe('custom error');

			fireEvent.input(control, { target: { value: 'a@b.co' } });

			expect(control.validity.customError).toBe(false);
			expect(control.validationMessage).toBe('');
		});

		it('keeps a message set outside the field on another input of the same field', async () => {
			const handleValidity = vi.fn();

			await render(
				svelte`
					<script lang="ts">
						let { handleValidity } = $props();
						const actionsRef: { current: { validate: () => void } | null } = { current: null };
					</script>
					<div>
						<Field.Root
							{actionsRef}
							validationMode="onBlur"
							validate={(value) => (value === 'cats' ? 'custom error' : null)}
						>
							<RadioGroup defaultValue="cats">
								<Radio.Root value="cats" data-testid="cats" />
								<Radio.Root value="dogs" data-testid="dogs" />
							</RadioGroup>
							<Field.Validity>
								{#snippet children(validity)}{handleValidity(validity)}{/snippet}
							</Field.Validity>
						</Field.Root>
						<button type="button" onclick={() => actionsRef.current?.validate()}>validate</button>
					</div>
				`,
				{ props: { handleValidity } },
			);

			const [cats, dogs] = document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

			fireEvent.click(screen.getByText('validate'));
			expect(cats.validationMessage).toBe('custom error');

			dogs.setCustomValidity('external error');
			fireEvent.click(screen.getByTestId('dogs'));

			expect(cats.validationMessage).toBe('');
			expect(dogs.validationMessage).toBe('external error');
			expect(handleValidity.mock.lastCall?.[0].validity.customError).toBe(true);
			expect(handleValidity.mock.lastCall?.[0].errors).toEqual(['external error']);
		});

		it.skipIf(isJSDOM)(
			'ignores a message set outside the field on a control barred from validation',
			async () => {
				const onFormSubmit = vi.fn();

				await render(
					svelte`
						<script lang="ts">let { onFormSubmit } = $props();</script>
						<Form {onFormSubmit}>
							<Field.Root name="field" validationMode="onChange">
								<Field.Control data-testid="control" readonly />
								<Field.Error data-testid="error" />
							</Field.Root>
							<button type="submit">submit</button>
						</Form>
					`,
					{ props: { onFormSubmit } },
				);

				const control = screen.getByTestId<HTMLInputElement>('control');
				expect(control.willValidate).toBe(false);
				control.setCustomValidity('external error');

				fireEvent.input(control, { target: { value: 'abc' } });

				expect(control).not.toHaveAttribute('data-invalid');
				expect(screen.queryByTestId('error')).toBe(null);

				fireEvent.click(screen.getByText('submit'));

				expect(onFormSubmit).toHaveBeenCalledTimes(1);
			},
		);

		it.skipIf(isJSDOM)('does not write its own message to a barred control', async () => {
			await render(svelte`
				<script lang="ts">
					let readOnly = $state(true);
				</script>
				<div>
					<Field.Root validationMode="onChange" validate={() => 'custom error'}>
						<Field.Control data-testid="control" readonly={readOnly} />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="button" onclick={() => (readOnly = false)}>make editable</button>
				</div>
			`);

			const control = screen.getByTestId<HTMLInputElement>('control');
			control.setCustomValidity('external error');

			fireEvent.input(control, { target: { value: 'abc' } });

			expect(screen.getByTestId('error')).toHaveTextContent('custom error');

			fireEvent.click(screen.getByText('make editable'));

			expect(control.validationMessage).toBe('external error');
		});
	});

	describe('style hooks', () => {
		describe('touched', () => {
			it('should apply [data-touched] style hook to all components when touched', async () => {
				await render(svelte`
					<Field.Root data-testid="root">
						<Field.Control data-testid="control" />
						<Field.Label data-testid="label" />
						<Field.Description data-testid="description" />
						<Field.Error data-testid="error" />
					</Field.Root>
				`);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');
				const label = screen.getByTestId('label');
				const description = screen.getByTestId('description');
				const error = screen.queryByTestId('error');

				expect(root).not.toHaveAttribute('data-touched');
				expect(control).not.toHaveAttribute('data-touched');
				expect(label).not.toHaveAttribute('data-touched');
				expect(description).not.toHaveAttribute('data-touched');
				expect(error).toBe(null);

				fireEvent.focus(control);
				fireEvent.blur(control);

				expect(root).toHaveAttribute('data-touched', '');
				expect(control).toHaveAttribute('data-touched', '');
				expect(label).toHaveAttribute('data-touched', '');
				expect(description).toHaveAttribute('data-touched', '');
				expect(error).toBe(null);
			});
		});

		describe('dirty', () => {
			it('should apply [data-dirty] style hook to all components when dirty', async () => {
				await render(svelte`
					<Field.Root data-testid="root">
						<Field.Control data-testid="control" />
						<Field.Label data-testid="label" />
						<Field.Description data-testid="description" />
						<Field.Error data-testid="error" />
					</Field.Root>
				`);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');
				const label = screen.getByTestId('label');
				const description = screen.getByTestId('description');

				expect(root).not.toHaveAttribute('data-dirty');
				expect(control).not.toHaveAttribute('data-dirty');
				expect(label).not.toHaveAttribute('data-dirty');
				expect(description).not.toHaveAttribute('data-dirty');

				fireEvent.input(control, { target: { value: 'value' } });

				expect(root).toHaveAttribute('data-dirty', '');
				expect(control).toHaveAttribute('data-dirty', '');
				expect(label).toHaveAttribute('data-dirty', '');
				expect(description).toHaveAttribute('data-dirty', '');

				fireEvent.input(control, { target: { value: '' } });

				expect(root).not.toHaveAttribute('data-dirty');
				expect(control).not.toHaveAttribute('data-dirty');
				expect(label).not.toHaveAttribute('data-dirty');
				expect(description).not.toHaveAttribute('data-dirty');
			});

			it('should clear [data-dirty] when a null-valued control returns to its empty initial value', async () => {
				await render(svelte`
					<Field.Root data-testid="root">
						<NumberField.Root>
							<NumberField.Input data-testid="control" />
						</NumberField.Root>
					</Field.Root>
				`);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');

				expect(root).not.toHaveAttribute('data-dirty');

				fireEvent.input(control, { target: { value: '5' } });
				await waitFor(() => {
					expect(root).toHaveAttribute('data-dirty', '');
				});

				fireEvent.input(control, { target: { value: '' } });
				await waitFor(() => {
					expect(root).not.toHaveAttribute('data-dirty');
				});
			});

			it('should clear [data-dirty] when a Select returns to its null initial value', async () => {
				await render(svelte`
					<script lang="ts">
						let value = $state<string | null>(null);
					</script>
					<div>
						<Field.Root data-testid="root">
							<Select.Root {value} onValueChange={(next) => (value = next)}>
								<Select.Trigger />
								<Select.Portal>
									<Select.Positioner>
										<Select.Popup>
											<Select.Item value="a" />
										</Select.Popup>
									</Select.Positioner>
								</Select.Portal>
							</Select.Root>
						</Field.Root>
						<button type="button" onclick={() => (value = 'a')}>set</button>
						<button type="button" onclick={() => (value = null)}>clear</button>
					</div>
				`);
				const root = screen.getByTestId('root');

				expect(root).not.toHaveAttribute('data-dirty');

				fireEvent.click(screen.getByText('set'));
				await waitFor(() => {
					expect(root).toHaveAttribute('data-dirty', '');
				});

				fireEvent.click(screen.getByText('clear'));
				await waitFor(() => {
					expect(root).not.toHaveAttribute('data-dirty');
				});
			});

			it('keeps [data-dirty] on a RadioGroup when returning to the first picked value', async () => {
				await render(svelte`
					<script lang="ts">
						let value = $state<string | null>(null);
					</script>
					<div>
						<Field.Root data-testid="root">
							<RadioGroup {value} onValueChange={(next) => (value = next as string | null)}>
								<Radio.Root value="a" />
								<Radio.Root value="b" />
							</RadioGroup>
						</Field.Root>
						<button type="button" onclick={() => (value = 'a')}>a</button>
						<button type="button" onclick={() => (value = 'b')}>b</button>
					</div>
				`);
				const root = screen.getByTestId('root');

				expect(root).not.toHaveAttribute('data-dirty');

				fireEvent.click(screen.getByText('a'));
				await waitFor(() => {
					expect(root).toHaveAttribute('data-dirty', '');
				});

				fireEvent.click(screen.getByText('b'));
				fireEvent.click(screen.getByText('a'));

				await waitFor(() => {
					expect(root).toHaveAttribute('data-dirty', '');
				});
			});
		});

		describe('control remount', () => {
			it('clears dirty after an empty text control returns to empty following a null-valued control', async () => {
				await render(svelte`
					<script lang="ts">
						let swapped = $state(false);
					</script>
					<div>
						<Field.Root data-testid="root">
							{#if swapped}
								<Field.Control data-testid="control" defaultValue="" />
							{:else}
								<NumberField.Root>
									<NumberField.Input />
								</NumberField.Root>
							{/if}
						</Field.Root>
						<button type="button" onclick={() => (swapped = true)}>swap</button>
					</div>
				`);
				const root = screen.getByTestId('root');

				fireEvent.click(screen.getByText('swap'));
				const control = screen.getByTestId('control');
				expect(root).not.toHaveAttribute('data-dirty');

				fireEvent.input(control, { target: { value: 'x' } });
				expect(root).toHaveAttribute('data-dirty', '');

				fireEvent.input(control, { target: { value: '' } });
				expect(root).not.toHaveAttribute('data-dirty');
			});

			it('keeps the original baseline when a controlled control remounts', async () => {
				await render(svelte`
					<script lang="ts">
						let value = $state('a');
						let mounted = $state(true);
					</script>
					<div>
						<Field.Root data-testid="root">
							{#if mounted}
								<Field.Control data-testid="control" {value} onValueChange={(next) => (value = next)} />
							{/if}
						</Field.Root>
						<button type="button" onclick={() => (mounted = !mounted)}>toggle</button>
					</div>
				`);
				const root = screen.getByTestId('root');

				fireEvent.input(screen.getByTestId('control'), { target: { value: 'b' } });
				await waitFor(() => {
					expect(root).toHaveAttribute('data-dirty', '');
				});

				fireEvent.click(screen.getByText('toggle'));
				fireEvent.click(screen.getByText('toggle'));

				expect(root).toHaveAttribute('data-dirty', '');

				fireEvent.input(screen.getByTestId('control'), { target: { value: 'a' } });
				await waitFor(() => {
					expect(root).not.toHaveAttribute('data-dirty');
				});
			});

			it('keeps the field baseline when the control is swapped', async () => {
				await render(svelte`
					<script lang="ts">
						let swapped = $state(false);
					</script>
					<div>
						<Field.Root data-testid="root">
							{#if swapped}
								<Field.Control data-testid="control" defaultValue="x" />
							{:else}
								<Field.Control defaultValue="a" />
							{/if}
						</Field.Root>
						<button type="button" onclick={() => (swapped = true)}>swap</button>
					</div>
				`);
				const root = screen.getByTestId('root');

				fireEvent.click(screen.getByText('swap'));
				const control = screen.getByTestId('control');

				fireEvent.input(control, { target: { value: 'y' } });
				await waitFor(() => {
					expect(root).toHaveAttribute('data-dirty', '');
				});

				// The baseline is still the field's original value, not the swapped-in control's default.
				fireEvent.input(control, { target: { value: 'a' } });
				await waitFor(() => {
					expect(root).not.toHaveAttribute('data-dirty');
				});
			});
		});

		describe('filled', () => {
			it('should apply [data-filled] style hook to all components when filled', async () => {
				await render(svelte`
					<Field.Root data-testid="root">
						<Field.Control data-testid="control" />
						<Field.Label data-testid="label" />
						<Field.Description data-testid="description" />
						<Field.Error data-testid="error" />
					</Field.Root>
				`);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');
				const label = screen.getByTestId('label');
				const description = screen.getByTestId('description');

				expect(root).not.toHaveAttribute('data-filled');
				expect(control).not.toHaveAttribute('data-filled');
				expect(label).not.toHaveAttribute('data-filled');
				expect(description).not.toHaveAttribute('data-filled');

				fireEvent.input(control, { target: { value: 'value' } });

				expect(root).toHaveAttribute('data-filled', '');
				expect(control).toHaveAttribute('data-filled', '');
				expect(label).toHaveAttribute('data-filled', '');
				expect(description).toHaveAttribute('data-filled', '');

				fireEvent.input(control, { target: { value: '' } });

				expect(root).not.toHaveAttribute('data-filled');
				expect(control).not.toHaveAttribute('data-filled');
				expect(label).not.toHaveAttribute('data-filled');
				expect(description).not.toHaveAttribute('data-filled');
			});

			it('changes [data-filled] when the value is changed externally', async () => {
				const { user } = await render(svelte`
					<script lang="ts">
						let value = $state('');
					</script>
					<div>
						<Field.Root>
							<Field.Control {value} oninput={(event) => (value = event.currentTarget.value)} />
						</Field.Root>
						<button onclick={() => (value = 'test')}>change</button>
						<button onclick={() => (value = '')}>reset</button>
					</div>
				`);

				expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled', '');

				await user.click(screen.getByRole('button', { name: 'change' }));
				expect(screen.getByRole('textbox')).toHaveAttribute('data-filled', '');

				await user.click(screen.getByRole('button', { name: 'reset' }));
				expect(screen.getByRole('textbox')).not.toHaveAttribute('data-filled', '');
			});
		});

		describe('focused', () => {
			it('should apply [data-focused] style hook to all components when focused', async () => {
				await render(svelte`
					<Field.Root data-testid="root">
						<Field.Control data-testid="control" />
						<Field.Label data-testid="label" />
						<Field.Description data-testid="description" />
						<Field.Error data-testid="error" />
					</Field.Root>
				`);

				const root = screen.getByTestId('root');
				const control = screen.getByTestId('control');
				const label = screen.getByTestId('label');
				const description = screen.getByTestId('description');

				expect(root).not.toHaveAttribute('data-focused');
				expect(control).not.toHaveAttribute('data-focused');
				expect(label).not.toHaveAttribute('data-focused');
				expect(description).not.toHaveAttribute('data-focused');

				fireEvent.focus(control);

				expect(root).toHaveAttribute('data-focused', '');
				expect(control).toHaveAttribute('data-focused', '');
				expect(label).toHaveAttribute('data-focused', '');
				expect(description).toHaveAttribute('data-focused', '');

				fireEvent.blur(control);

				expect(root).not.toHaveAttribute('data-focused');
				expect(control).not.toHaveAttribute('data-focused');
				expect(label).not.toHaveAttribute('data-focused');
				expect(description).not.toHaveAttribute('data-focused');
			});
		});
	});

	describe('defaultValue behavior', () => {
		it('should not reset to defaultValue when input value is programmatically changed and then focused', async () => {
			await render(svelte`
				<Field.Root>
					<Field.Control defaultValue="foo" data-testid="input" />
				</Field.Root>
			`);

			const input = screen.getByTestId('input') as HTMLInputElement;

			expect(input.value).toBe('foo');

			input.value = '';

			expect(input.value).toBe('');

			fireEvent.focus(input);

			expect(input.value).toBe('');
		});

		it('should not reset to defaultValue when input value is programmatically changed to non-empty value and then focused', async () => {
			await render(svelte`
				<Field.Root>
					<Field.Control defaultValue="foo" data-testid="input" />
				</Field.Root>
			`);

			const input = screen.getByTestId('input') as HTMLInputElement;

			expect(input.value).toBe('foo');

			input.value = 'abc';

			expect(input.value).toBe('abc');

			fireEvent.focus(input);

			expect(input.value).toBe('abc');
		});
	});

	describe('prop: dirty', () => {
		it('controls the dirty state', async () => {
			await render(svelte`
				<Field.Root data-testid="root" dirty>
					<Field.Control data-testid="control" />
					<Field.Label data-testid="label" />
					<Field.Description data-testid="description" />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			['root', 'control', 'label', 'description'].forEach((part) => {
				expect(screen.getByTestId(part)).toHaveAttribute('data-dirty');
			});
		});

		it('uses the controlled dirty state for required validation', async () => {
			await render(svelte`
				<Field.Root dirty validationMode="onBlur">
					<Field.Control data-testid="control" required />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			const control = screen.getByTestId('control');

			fireEvent.focus(control);
			fireEvent.blur(control);

			expect(control).toHaveAttribute('aria-invalid', 'true');
			expect(screen.getByTestId('error')).not.toBe(null);
		});

		it('does not update controlled dirty state from user input', async () => {
			await render(svelte`
				<Field.Root data-testid="root" dirty={false}>
					<Field.Control />
				</Field.Root>
			`);

			fireEvent.input(screen.getByRole('textbox'), { target: { value: 'changed' } });

			expect(screen.getByTestId('root')).not.toHaveAttribute('data-dirty');
		});
	});

	describe('prop: touched', () => {
		it('controls the touched state', async () => {
			await render(svelte`
				<Field.Root data-testid="root" touched>
					<Field.Control data-testid="control" />
					<Field.Label data-testid="label" />
					<Field.Description data-testid="description" />
					<Field.Error data-testid="error" />
				</Field.Root>
			`);

			['root', 'control', 'label', 'description'].forEach((part) => {
				expect(screen.getByTestId(part)).toHaveAttribute('data-touched');
			});
		});

		it('does not update controlled touched state on blur', async () => {
			await render(svelte`
				<Field.Root data-testid="root" touched={false}>
					<Field.Control />
				</Field.Root>
			`);

			fireEvent.focus(screen.getByRole('textbox'));
			fireEvent.blur(screen.getByRole('textbox'));

			expect(screen.getByTestId('root')).not.toHaveAttribute('data-touched');
		});
	});

	describe('prop: actionsRef', () => {
		it('validates the field when the `validate` method is called', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					const actionsRef: { current: { validate: () => void } | null } = { current: null };
				</script>
				<div>
					<Field.Root name="username" {actionsRef}>
						<Field.Control defaultValue="" required />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="button" onclick={() => actionsRef.current?.validate()}>validate</button>
				</div>
			`);

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(screen.getByText('validate'));

			expect(screen.queryByTestId('error')).not.toBe(null);
		});

		it('validates a logical field without a mounted control', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					const actionsRef: { current: { validate: () => void } | null } = { current: null };
				</script>
				<div>
					<Field.Root {actionsRef} validate={() => 'Logical field error'}>
						<Field.Error />
					</Field.Root>
					<button type="button" onclick={() => actionsRef.current?.validate()}>validate</button>
				</div>
			`);

			await user.click(screen.getByRole('button', { name: 'validate' }));

			expect(screen.getByText('Logical field error')).toBeVisible();
		});

		it('validates the current control value when the `validate` method is called', async () => {
			const validate = vi.fn((value: unknown) => (value === 'valid' ? null : 'error'));

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { validate } = $props();
						const actionsRef: { current: { validate: () => void } | null } = { current: null };
					</script>
					<div>
						<Field.Root {actionsRef} {validate}>
							<Field.Control />
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="button" onclick={() => actionsRef.current?.validate()}>validate</button>
					</div>
				`,
				{ props: { validate } },
			);
			const control = screen.getByRole('textbox');

			fireEvent.input(control, { target: { value: 'valid' } });
			await user.click(screen.getByText('validate'));

			expect(validate.mock.lastCall?.[0]).toBe('valid');
			expect(screen.queryByTestId('error')).toBe(null);
		});

		// Svelte: React's `useImperativeHandle` clears the ref when the component unmounts.
		it('clears the ref on unmount', async () => {
			const actionsRef: { current: { validate: () => void } | null } = { current: null };
			const { unmount } = await render(
				svelte`
					<script lang="ts">
						let { actionsRef } = $props();
					</script>
					<Field.Root {actionsRef} />
				`,
				{ props: { actionsRef } },
			);

			expect(actionsRef.current).not.toBe(null);
			unmount();
			expect(actionsRef.current).toBe(null);
		});

		// Svelte: a keyed swap with an outro mounts the new Field before the old one's cleanup runs.
		// jsdom runs no outro, so the swap is never concurrent there.
		it.skipIf(isJSDOM)('keeps the actions of a keyed replacement in a shared ref', async () => {
			const actionsRef: { current: { validate: () => void } | null } = { current: null };
			const { user } = await render(
				svelte`
					<script lang="ts">
						import { fade } from 'svelte/transition';
						let { actionsRef } = $props();
						let version = $state(0);
					</script>
					{#key version}
						<div out:fade={{ duration: 100 }}>
							<Field.Root {actionsRef}>
								<Field.Control data-testid="control" />
							</Field.Root>
						</div>
					{/key}
					<button type="button" onclick={() => (version += 1)}>Replace</button>
				`,
				{ props: { actionsRef } },
			);

			await user.click(screen.getByRole('button', { name: 'Replace' }));
			await waitFor(() => expect(screen.getAllByTestId('control')).toHaveLength(1));

			expect(actionsRef.current).not.toBe(null);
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
