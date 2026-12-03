// Ported from mui/base-ui packages/react/src/form/Form.test.tsx @ v1.9.0
// React's `onSubmit` is the DOM `onsubmit` prop here, and `onChange` on a text input is the DOM
// `input` event, so `fireEvent.change` is `fireEvent.input`.
import { expect, vi, describe, it } from 'vitest';
import { Form } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	screen,
	svelte,
	waitFor,
	within,
} from '../../utils/index.js';

describe('<Form />', () => {
	const { render } = createRenderer();

	describeConformance(Form, () => ({
		refInstanceof: window.HTMLFormElement,
		render,
	}));

	it('does not submit if there are errors', async () => {
		const onSubmit = vi.fn();

		const { user } = await render(
			svelte`
				<script lang="ts">let { onSubmit } = $props();</script>
				<Form onsubmit={onSubmit}>
					<Field.Root>
						<Field.Control required />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button>Submit</button>
				</Form>
			`,
			{ props: { onSubmit } },
		);

		const submit = screen.getByRole('button');

		await user.click(submit);

		expect(screen.getByTestId('error')).toBeInTheDocument();
		expect(onSubmit.mock.calls.length > 0).toBe(false);
	});

	it('blocks submit and focuses the first invalid field across custom and native validation', async () => {
		const onFormSubmit = vi.fn();
		const select = vi.spyOn(HTMLInputElement.prototype, 'select');

		try {
			const { user } = await render(
				svelte`
					<script lang="ts">let { onFormSubmit } = $props();</script>
					<Form {onFormSubmit}>
						<Field.Root name="custom" validate={() => 'custom error'}>
							<Field.Control data-testid="custom" />
						</Field.Root>
						<Field.Root name="native">
							<Field.Control data-testid="native" required />
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { onFormSubmit } },
			);

			await user.click(screen.getByRole('button', { name: 'Submit' }));

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('custom')).toHaveFocus();
			expect(select).toHaveBeenCalledTimes(1);
		} finally {
			select.mockRestore();
		}
	});

	// Svelte: a keyed `{#key}` swap with an outro mounts the new Field before the old one is torn down, so the old
	// registration's cleanup must not remove the entry the new one wrote under the same control id.
	// jsdom runs no outro, so the swap is never concurrent there.
	it.skipIf(isJSDOM)(
		'keeps a keyed replacement field registered when its control keeps the same id',
		async () => {
			const onFormSubmit = vi.fn();

			const { user } = await render(
				svelte`
				<script lang="ts">
					let { onFormSubmit } = $props();
					import { fade } from 'svelte/transition';
					let version = $state(0);
				</script>
				<Form {onFormSubmit}>
					{#key version}
						<div out:fade={{ duration: 100 }}>
							<Field.Root name="username">
								<Field.Control id="username" defaultValue="alice" />
							</Field.Root>
						</div>
					{/key}
					<button type="button" onclick={() => (version += 1)}>Replace</button>
					<button type="submit">Submit</button>
				</Form>
			`,
				{ props: { onFormSubmit } },
			);

			await user.click(screen.getByRole('button', { name: 'Replace' }));
			await waitFor(() => expect(document.querySelectorAll('#username')).toHaveLength(1));
			await user.click(screen.getByRole('button', { name: 'Submit' }));

			expect(onFormSubmit).toHaveBeenCalledTimes(1);
			expect(onFormSubmit.mock.calls[0][0]).toEqual({ username: 'alice' });
		},
	);

	// Svelte: as above, and the outgoing Field's async validator settles during its outro. Its
	// validity update must not overwrite the replacement's entry, or its teardown would then remove it.
	// It holds because Svelte does not run effects in an outroing branch, so the write never happens.
	it.skipIf(isJSDOM)(
		'keeps a keyed replacement field registered when the old field validates during its outro',
		async () => {
			const onFormSubmit = vi.fn();
			let settle: (error: string | null) => void = () => {};
			const validate = vi.fn((value: unknown) =>
				value === 'pending'
					? new Promise<string | null>((resolve) => {
							settle = resolve;
						})
					: null,
			);

			const { user } = await render(
				svelte`
				<script lang="ts">
					let { onFormSubmit, validate } = $props();
					import { fade } from 'svelte/transition';
					let version = $state(0);
				</script>
				<Form {onFormSubmit}>
					{#key version}
						<div out:fade={{ duration: 300 }}>
							<Field.Root name="username" validationMode="onChange" {validate}>
								<Field.Control id="username" data-testid="control-{version}" />
							</Field.Root>
						</div>
					{/key}
					<button type="button" onclick={() => (version += 1)}>Replace</button>
					<button type="submit">Submit</button>
				</Form>
			`,
				{ props: { onFormSubmit, validate } },
			);

			await user.type(screen.getByTestId('control-0'), 'pending');
			await user.click(screen.getByRole('button', { name: 'Replace' }));
			await user.type(screen.getByTestId('control-1'), 'bob');
			settle('old error');
			await waitFor(() => expect(screen.queryByTestId('control-0')).toBe(null));
			await user.click(screen.getByRole('button', { name: 'Submit' }));

			expect(onFormSubmit).toHaveBeenCalledTimes(1);
			expect(onFormSubmit.mock.calls[0][0]).toEqual({ username: 'bob' });
		},
	);

	it('keeps focusing the first invalid field after a control value changes', async () => {
		const { user } = await render(svelte`
			<Form>
				<Field.Root name="a">
					<Checkbox.Root required data-testid="a" />
				</Field.Root>
				<Field.Root name="b">
					<Checkbox.Root required data-testid="b" />
				</Field.Root>
				<button type="submit">Submit</button>
			</Form>
		`);

		const checkboxA = screen.getByTestId('a');
		const submit = screen.getByRole('button', { name: 'Submit' });

		await user.click(submit);
		expect(checkboxA).toHaveFocus();

		// Toggling the checkbox updates its field control registration.
		await user.click(checkboxA);
		await user.click(checkboxA);

		await user.click(submit);
		expect(checkboxA).toHaveFocus();
	});

	it('keeps the registration-order focus fallback stable across disconnected trees', async () => {
		const firstHost = document.createElement('div');
		const secondHost = document.createElement('div');
		const firstContainer = document.createElement('div');
		const secondContainer = document.createElement('div');
		const firstRoot = firstHost.attachShadow({ mode: 'open' });
		const secondRoot = secondHost.attachShadow({ mode: 'open' });
		firstRoot.append(firstContainer);
		secondRoot.append(secondContainer);
		document.body.append(firstHost, secondHost);

		try {
			const { unmount } = await render(
				svelte`
					<script lang="ts">
						import TestPortal from '../../utils/TestPortal.svelte';
						let { firstContainer, secondContainer } = $props();
					</script>
					<Form>
						<TestPortal container={firstContainer}>
							<Field.Root name="a">
								<Checkbox.Root required data-testid="a" />
							</Field.Root>
						</TestPortal>
						<TestPortal container={secondContainer}>
							<Field.Root name="b">
								<Checkbox.Root required data-testid="b" />
							</Field.Root>
						</TestPortal>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { firstContainer, secondContainer } },
			);

			try {
				const checkboxA = within(firstContainer).getByTestId('a');
				const submit = screen.getByRole('button', { name: 'Submit' });
				const form = submit.closest('form');
				if (!form) {
					throw new Error('Expected submit button to be inside a form');
				}

				fireEvent.submit(form);
				expect(firstRoot.activeElement).toBe(checkboxA);

				fireEvent.click(checkboxA);
				fireEvent.click(checkboxA);
				fireEvent.submit(form);

				expect(firstRoot.activeElement).toBe(checkboxA);
			} finally {
				await unmount();
			}
		} finally {
			firstHost.remove();
			secondHost.remove();
		}
	});

	it('focuses the first invalid field in document order when keyed fields are reordered', async () => {
		// A keyed each block moves the DOM nodes without remounting, so the internal registration Map
		// keeps the original order while the DOM order flips.
		const { user } = await render(svelte`
			<script lang="ts">
				let names = $state(['a', 'b']);
			</script>
			<button type="button" onclick={() => (names = ['b', 'a'])}>Reorder</button>
			<Form>
				{#each names as name (name)}
					<Field.Root {name}>
						<Checkbox.Root required data-testid={name} />
					</Field.Root>
				{/each}
				<button type="submit">Submit</button>
			</Form>
		`);

		await user.click(screen.getByRole('button', { name: 'Reorder' }));

		await user.click(screen.getByRole('button', { name: 'Submit' }));
		expect(screen.getByTestId('b')).toHaveFocus();
	});

	it('submits when a valid async validator is pending', async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => {
			event.preventDefault();
		});
		const validate = vi.fn(() => new Promise<null>(() => {}));

		await render(
			svelte`
				<script lang="ts">let { onSubmit, validate } = $props();</script>
				<Form onsubmit={onSubmit}>
					<Field.Root {validate}>
						<Field.Control />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onSubmit, validate } },
		);

		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

		expect(validate).toHaveBeenCalledTimes(1);
		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('re-runs an onBlur cross-field validator on submit', async () => {
		const onFormSubmit = vi.fn();
		const validate = vi.fn((value: unknown, formValues: Record<string, unknown>) =>
			value !== formValues.password ? 'Passwords do not match' : null,
		);

		await render(
			svelte`
				<script lang="ts">let { onFormSubmit, validate } = $props();</script>
				<Form {onFormSubmit}>
					<Field.Root name="password" validationMode="onBlur">
						<Field.Control data-testid="password" />
					</Field.Root>
					<Field.Root name="confirmPassword" validationMode="onBlur" {validate}>
						<Field.Control data-testid="confirm" />
						<Field.Error data-testid="confirm-error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onFormSubmit, validate } },
		);

		const password = screen.getByTestId('password');
		const confirm = screen.getByTestId('confirm');

		fireEvent.input(password, { target: { value: 'secret' } });
		fireEvent.input(confirm, { target: { value: 'typo' } });
		fireEvent.blur(confirm);

		expect(validate).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('confirm-error')).toHaveTextContent('Passwords do not match');

		fireEvent.input(password, { target: { value: 'typo' } });
		fireEvent.blur(password);

		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

		expect(validate).toHaveBeenCalledTimes(2);
		expect(screen.queryByTestId('confirm-error')).toBe(null);
		expect(onFormSubmit).toHaveBeenCalledTimes(1);
	});

	it('retires a stale async validation result on the next submit', async () => {
		const onFormSubmit = vi.fn();
		const validate = vi.fn((value: unknown) =>
			Promise.resolve(value === 'bad' ? 'async error' : null),
		);

		await render(
			svelte`
				<script lang="ts">let { onFormSubmit, validate } = $props();</script>
				<Form {onFormSubmit}>
					<Field.Root name="field" validationMode="onSubmit" {validate}>
						<Field.Control data-testid="control" defaultValue="bad" />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onFormSubmit, validate } },
		);

		const control = screen.getByTestId('control');
		const submit = screen.getByRole('button', { name: 'Submit' });

		fireEvent.click(submit);

		expect(onFormSubmit).toHaveBeenCalledTimes(1);

		await flushMicrotasks();

		await waitFor(() => {
			expect(screen.getByTestId('error')).toHaveTextContent('async error');
		});

		fireEvent.input(control, { target: { value: 'good' } });
		fireEvent.click(submit);

		expect(onFormSubmit).toHaveBeenCalledTimes(2);

		expect(screen.queryByTestId('error')).toBe(null);

		await flushMicrotasks();
	});

	it.each([{ validationMode: 'onBlur' as const }, { validationMode: 'onChange' as const }])(
		'blocks submission on a resolved async error in $validationMode mode',
		async ({ validationMode }) => {
			const onFormSubmit = vi.fn();
			const validate = vi.fn((value: unknown) =>
				Promise.resolve(value === 'taken' ? 'Username is taken' : null),
			);

			await render(
				svelte`
					<script lang="ts">let { onFormSubmit, validate, validationMode } = $props();</script>
					<Form {onFormSubmit}>
						<Field.Root name="username" {validationMode} {validate}>
							<Field.Control data-testid="control" />
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { onFormSubmit, validate, validationMode } },
			);

			const control = screen.getByTestId('control');

			fireEvent.input(control, { target: { value: 'taken' } });
			fireEvent.blur(control);
			await flushMicrotasks();

			await waitFor(() => {
				expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');
			});

			fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId('error')).toHaveTextContent('Username is taken');

			await flushMicrotasks();
		},
	);

	it('does not submit if an unnamed registered field control is invalid', async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => {
			event.preventDefault();
		});

		const { user } = await render(
			svelte`
				<script lang="ts">let { onSubmit } = $props();</script>
				<Form onsubmit={onSubmit}>
					<Field.Root>
						<Switch.Root required />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onSubmit } },
		);

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByRole('switch')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).toBeInTheDocument();
	});

	it('clears invalid state for an unnamed registered field control on change', async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => {
			event.preventDefault();
		});

		const { user } = await render(
			svelte`
				<script lang="ts">let { onSubmit } = $props();</script>
				<Form onsubmit={onSubmit}>
					<Field.Root>
						<Switch.Root required />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onSubmit } },
		);

		const submit = screen.getByRole('button', { name: 'Submit' });
		const switchControl = screen.getByRole('switch');

		await user.click(submit);

		expect(onSubmit).not.toHaveBeenCalled();
		expect(switchControl).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).toBeInTheDocument();

		await user.click(switchControl);

		expect(switchControl).not.toHaveAttribute('aria-invalid');
		expect(screen.queryByTestId('error')).toBe(null);

		await user.click(submit);

		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('keeps same-name field validity scoped on submit', async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => {
			event.preventDefault();
		});

		const { user } = await render(
			svelte`
				<script lang="ts">let { onSubmit } = $props();</script>
				<Form onsubmit={onSubmit}>
					<Field.Root name="shared">
						<Switch.Root required data-testid="first" />
						<Field.Error data-testid="first-error" />
					</Field.Root>
					<Field.Root name="shared">
						<Switch.Root required defaultChecked data-testid="second" />
						<Field.Error data-testid="second-error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onSubmit } },
		);

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId('first')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('first-error')).toBeInTheDocument();
		expect(screen.getByTestId('second')).not.toHaveAttribute('aria-invalid');
		expect(screen.queryByTestId('second-error')).toBe(null);
	});

	it('removes the previous registered field id when another control takes over', async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => {
			event.preventDefault();
		});

		const { user } = await render(
			svelte`
				<script lang="ts">let { onSubmit } = $props();</script>
				<Form onsubmit={onSubmit}>
					<Field.Root>
						<Switch.Root required data-testid="first" />
						<Switch.Root required defaultChecked data-testid="second" />
						<Field.Error data-testid="error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { onSubmit } },
		);

		const submit = screen.getByRole('button', { name: 'Submit' });

		await user.click(submit);

		expect(onSubmit).toHaveBeenCalledTimes(1);
		expect(screen.queryByTestId('error')).toBe(null);
		expect(screen.getByTestId('first')).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('second')).not.toHaveAttribute('aria-invalid');
	});

	it('unmounted fields should be removed from the form', async () => {
		const submitSpy = vi.fn((event: SubmitEvent) => event.preventDefault());

		const { user } = await render(
			svelte`
				<script lang="ts">
					let { submitSpy } = $props();
					let checked = $state(true);
				</script>
				<Form onsubmit={submitSpy}>
					<Field.Root name="name">
						<Field.Control defaultValue="Alice" />
					</Field.Root>

					<input type="checkbox" {checked} onchange={() => (checked = !checked)} />

					{#if checked}
						<Field.Root name="email">
							<Field.Control defaultValue="" required data-testid="email" />
						</Field.Root>
					{/if}

					<button>Submit</button>
				</Form>
			`,
			{ props: { submitSpy } },
		);

		const submit = screen.getByText('Submit');

		await user.click(submit);
		expect(submitSpy.mock.calls.length).toBe(0);
		expect(screen.getByTestId('email')).toHaveAttribute('aria-invalid', 'true');

		await user.click(screen.getByRole('checkbox'));
		await user.click(submit);
		expect(submitSpy.mock.calls.length).toBe(1);
	});

	it('excludes disabled fieldset fields from validation and onFormSubmit values', async () => {
		const handleSubmit = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { handleSubmit } = $props();</script>
				<Form onFormSubmit={handleSubmit}>
					<Fieldset.Root disabled>
						<Field.Root name="disabled">
							<Field.Control required data-testid="disabled" />
						</Field.Root>
					</Fieldset.Root>
					<Field.Root name="enabled">
						<Field.Control defaultValue="sent" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { handleSubmit } },
		);

		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({ enabled: 'sent' });
		expect(screen.getByTestId('disabled')).not.toHaveAttribute('aria-invalid');
	});

	it('clears invalid UI when a fieldset field becomes disabled', async () => {
		const handleSubmit = vi.fn();

		const { user } = await render(
			svelte`
				<script lang="ts">
					let { handleSubmit } = $props();
					let disabled = $state(false);
				</script>
				<Form onFormSubmit={handleSubmit}>
					<Fieldset.Root {disabled}>
						<Field.Root name="disabled">
							<Field.Control required data-testid="control" />
							<Field.Error data-testid="error" />
						</Field.Root>
					</Fieldset.Root>
					<button type="button" onclick={() => (disabled = true)}>Disable</button>
					<button type="button" onclick={() => (disabled = false)}>Enable</button>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { handleSubmit } },
		);

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Disable' }));

		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');
		expect(screen.queryByTestId('error')).toBe(null);

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

		await user.click(screen.getByRole('button', { name: 'Enable' }));
		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).toBeInTheDocument();
	});

	it('clears invalid attributes when a field control becomes disabled', async () => {
		const handleSubmit = vi.fn();

		const { user } = await render(
			svelte`
				<script lang="ts">
					let { handleSubmit } = $props();
					let disabled = $state(false);
				</script>
				<Form onFormSubmit={handleSubmit}>
					<Field.Root name="disabled">
						<Field.Control {disabled} required data-testid="control" />
					</Field.Root>
					<button type="button" onclick={() => (disabled = true)}>Disable</button>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { handleSubmit } },
		);

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

		await user.click(screen.getByRole('button', { name: 'Disable' }));

		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('control')).not.toHaveAttribute('aria-invalid');

		await user.click(screen.getByRole('button', { name: 'Submit' }));

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});
	});

	it('re-registers field controls when they become enabled again', async () => {
		const handleSubmit = vi.fn();

		const { user } = await render(
			svelte`
				<script lang="ts">
					let { handleSubmit } = $props();
					let disabled = $state(false);
				</script>
				<Form onFormSubmit={handleSubmit}>
					<Field.Root name="control">
						<Field.Control {disabled} required data-testid="control" />
					</Field.Root>
					<button type="button" onclick={() => (disabled = true)}>Disable</button>
					<button type="button" onclick={() => (disabled = false)}>Enable</button>
					<button type="submit">Submit</button>
				</Form>
			`,
			{ props: { handleSubmit } },
		);
		const submit = screen.getByRole('button', { name: 'Submit' });

		await user.click(submit);

		expect(handleSubmit).not.toHaveBeenCalled();
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

		await user.click(screen.getByRole('button', { name: 'Disable' }));
		await user.click(submit);

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({});

		await user.click(screen.getByRole('button', { name: 'Enable' }));
		await user.click(submit);

		expect(handleSubmit).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('control')).toHaveAttribute('aria-invalid', 'true');

		await user.type(screen.getByTestId('control'), 'sent');
		await user.click(submit);

		expect(handleSubmit).toHaveBeenCalledTimes(2);
		expect(handleSubmit.mock.lastCall?.[0]).toEqual({ control: 'sent' });
	});

	describe('prop: errors', () => {
		it('should mark <Field.Control> as invalid and populate <Field.Error>', async () => {
			await render(svelte`
				<Form errors={{ foo: 'bar' }}>
					<Field.Root name="foo">
						<Field.Control />
						<Field.Error data-testid="error" />
					</Field.Root>
				</Form>
			`);

			expect(screen.getByTestId('error')).toHaveTextContent('bar');
			expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
		});

		it('should not mark <Field.Control> as invalid if no error is provided', async () => {
			await render(svelte`
				<Form>
					<Field.Root name="foo">
						<Field.Control />
						<Field.Error data-testid="error" />
					</Field.Root>
				</Form>
			`);

			expect(screen.queryByTestId('error')).toBe(null);
			expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
		});

		it('focuses asynchronously replaced external errors and clears only the changed own property', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let errors = $state.raw<Record<string, string> | undefined>();
				</script>
				<Form
					{errors}
					onFormSubmit={() => {
						const nextErrors = Object.create(null) as Record<string, string>;
						nextErrors.first = 'First error';
						nextErrors.second = 'Second error';
						Promise.resolve().then(() => (errors = nextErrors));
					}}
				>
					<Field.Root name="first">
						<Field.Control data-testid="first" />
						<Field.Error data-testid="first-error" />
					</Field.Root>
					<Field.Root name="second">
						<Field.Control data-testid="second" />
						<Field.Error data-testid="second-error" />
					</Field.Root>
					<button type="submit">Submit</button>
				</Form>
			`);

			await user.click(screen.getByRole('button', { name: 'Submit' }));
			await waitFor(() => expect(screen.getByTestId('first')).toHaveFocus());
			expect(screen.getByTestId('first-error')).toHaveTextContent('First error');
			expect(screen.getByTestId('second-error')).toHaveTextContent('Second error');

			await user.type(screen.getByTestId('first'), 'a');

			expect(screen.queryByTestId('first-error')).toBe(null);
			expect(screen.getByTestId('second-error')).toHaveTextContent('Second error');
		});

		const App = svelte`
			<script lang="ts">
				let errors = $state.raw<Record<string, string>>({});
			</script>
			<Form
				{errors}
				onsubmit={(event) => {
					event.preventDefault();
					const formData = new FormData(event.currentTarget);
					const name = formData.get('name') as string;
					const age = formData.get('age') as string;

					errors = {
						...(name === '' && { name: 'Name is required' }),
						...(age === '' && { age: 'Age is required' }),
					};
				}}
			>
				<Field.Root name="name">
					<Field.Control data-testid="name" />
					<Field.Error data-testid="name-error" />
				</Field.Root>
				<Field.Root name="age">
					<Field.Control data-testid="age" />
					<Field.Error data-testid="age-error" />
				</Field.Root>
				<button type="submit">Submit</button>
			</Form>
		`;

		it('focuses the first invalid field only on submit', async () => {
			const { user } = await render(App);

			const submit = screen.getByRole('button');
			const name = screen.getByTestId('name');
			const age = screen.getByTestId('age');

			await user.click(submit);

			expect(name).toHaveFocus();

			fireEvent.input(name, { target: { value: 'John' } });

			expect(age).not.toHaveFocus();

			await user.click(submit);

			expect(age).toHaveFocus();

			fireEvent.input(age, { target: { value: '42' } });

			await user.click(submit);

			expect(age).not.toHaveFocus();
		});

		it('does not swap focus immediately on change after two submissions', async () => {
			const { user } = await render(App);

			const submit = screen.getByRole('button');
			const name = screen.getByTestId('name');
			const age = screen.getByTestId('age');

			await user.click(submit);

			expect(name).toHaveFocus();

			await user.click(submit);

			fireEvent.input(name, { target: { value: 'John' } });

			expect(age).not.toHaveFocus();
		});

		it('removes errors upon change', async () => {
			await render(App);

			const name = screen.getByTestId('name');
			const age = screen.getByTestId('age');

			fireEvent.click(screen.getByText('Submit'));

			expect(screen.queryByTestId('name-error')).not.toBe(null);
			expect(screen.queryByTestId('age-error')).not.toBe(null);

			fireEvent.input(name, { target: { value: 'John' } });
			fireEvent.input(age, { target: { value: '42' } });
			expect(screen.queryByTestId('name-error')).toBe(null);
			expect(screen.queryByTestId('age-error')).toBe(null);
		});

		it('runs field validation on first change after Form error is set', async () => {
			const validateSpy = vi.fn((value: unknown) => {
				// oxlint-disable-next-line vitest/no-conditional-in-test
				if (value === 'abcd') {
					return 'field error';
				}
				return null;
			});

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { validateSpy } = $props();
						let errors = $state.raw<Record<string, string>>({});
					</script>
					<Form
						{errors}
						onsubmit={(event) => {
							event.preventDefault();
							const formData = new FormData(event.currentTarget);
							const name = formData.get('name') as string;

							if (name === 'abcde') {
								errors = { name: 'submit error' };
							} else {
								errors = {};
							}
						}}
					>
						<Field.Root name="name" validate={validateSpy}>
							<Field.Control data-testid="name" />
							<Field.Error data-testid="name-error" />
						</Field.Root>
						<button type="submit">Submit</button>
					</Form>
				`,
				{ props: { validateSpy } },
			);

			const input = screen.getByTestId('name');
			await user.click(input);
			await user.keyboard('abcde');
			await user.click(screen.getByRole('button', { name: 'Submit' }));
			expect(screen.queryByTestId('name-error')).not.toBe(null);
			expect(screen.getByTestId('name-error')).toHaveTextContent('submit error');

			validateSpy.mockClear();

			await user.click(input);
			// value changes from 'abcde' to 'abcd'
			await user.keyboard('{Backspace}');
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(screen.queryByTestId('name-error')).not.toBe(null);
			expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
		});

		it('runs field validation on change when invalid prop is true and validationMode is onChange', async () => {
			const validateSpy = vi.fn(() => 'field error');

			const { user } = await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Form errors={{ name: 'server error' }}>
						<Field.Root name="name" invalid validate={validateSpy} validationMode="onChange">
							<Field.Control data-testid="name" />
							<Field.Error data-testid="name-error" />
						</Field.Root>
					</Form>
				`,
				{ props: { validateSpy } },
			);

			const input = screen.getByTestId('name');
			expect(screen.getByTestId('name-error')).toHaveTextContent('server error');

			await user.click(input);
			await user.keyboard('a');

			expect(validateSpy.mock.calls.length).toBe(1);
			expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('does not run field validation on change for onBlur mode when invalid prop is true', async () => {
			const validateSpy = vi.fn(() => 'field error');

			const { user } = await render(
				svelte`
					<script lang="ts">let { validateSpy } = $props();</script>
					<Form errors={{ name: 'server error' }}>
						<Field.Root name="name" invalid validate={validateSpy} validationMode="onBlur">
							<Field.Control data-testid="name" />
							<Field.Error data-testid="name-error" />
						</Field.Root>
					</Form>
				`,
				{ props: { validateSpy } },
			);

			const input = screen.getByTestId('name');
			expect(screen.getByTestId('name-error')).toHaveTextContent('server error');

			await user.click(input);
			await user.keyboard('a');
			expect(validateSpy.mock.calls.length).toBe(0);
			expect(screen.queryByTestId('name-error')).toBe(null);

			await user.tab();
			expect(validateSpy.mock.calls.length).toBe(1);
			expect(screen.getByTestId('name-error')).toHaveTextContent('field error');
		});

		it('removes errors for every field that changes within a single commit', async () => {
			const errors = { a: 'A error', b: 'B error', c: 'C error' };

			await render(
				svelte`
					<script lang="ts">
						let { errors } = $props();
						let a = $state(false);
						let b = $state(false);
						let c = $state(false);
					</script>
					<Form {errors}>
						<Field.Root name="a">
							<Switch.Root checked={a} onCheckedChange={(next) => (a = next)} />
							<Field.Error data-testid="a-error" />
						</Field.Root>
						<Field.Root name="b">
							<Switch.Root checked={b} onCheckedChange={(next) => (b = next)} />
							<Field.Error data-testid="b-error" />
						</Field.Root>
						<Field.Root name="c">
							<Switch.Root checked={c} onCheckedChange={(next) => (c = next)} />
							<Field.Error data-testid="c-error" />
						</Field.Root>
						<button
							type="button"
							onclick={() => {
								a = true;
								b = true;
							}}
						>
							Change both
						</button>
					</Form>
				`,
				{ props: { errors } },
			);

			expect(screen.queryByTestId('a-error')).not.toBe(null);
			expect(screen.queryByTestId('b-error')).not.toBe(null);
			expect(screen.queryByTestId('c-error')).not.toBe(null);

			fireEvent.click(screen.getByText('Change both'));
			await flushMicrotasks();

			expect(screen.queryByTestId('a-error')).toBe(null);
			expect(screen.queryByTestId('b-error')).toBe(null);
			expect(screen.queryByTestId('c-error')).not.toBe(null);
		});
	});

	describe('prop: onFormSubmit', () => {
		it('runs when the form is submitted', async () => {
			const submitSpy = vi.fn((formValues, eventDetails) => ({ formValues, eventDetails }));

			await render(
				svelte`
					<script lang="ts">let { submitSpy } = $props();</script>
					<Form onFormSubmit={submitSpy}>
						<Field.Root name="username">
							<Field.Control defaultValue="alice132" />
						</Field.Root>
						<Field.Root name="quantity">
							<NumberField.Root defaultValue={5}>
								<NumberField.Input />
							</NumberField.Root>
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { submitSpy } },
			);

			fireEvent.click(screen.getByText('submit'));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value.formValues).toEqual({
				username: 'alice132',
				quantity: 5,
			});
			expect(submitSpy.mock.results.at(-1)?.value.eventDetails.event.defaultPrevented).toBe(true);
		});

		it('does not run when the form is invalid', async () => {
			const submitSpy = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { submitSpy } = $props();</script>
					<Form onFormSubmit={submitSpy}>
						<Field.Root name="username">
							<Field.Control defaultValue="" required />
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
				`,
				{ props: { submitSpy } },
			);
			expect(screen.queryByTestId('error')).toBe(null);
			fireEvent.click(screen.getByText('submit'));
			expect(submitSpy.mock.calls.length).toBe(0);
			expect(screen.queryByTestId('error')).not.toBe(null);
		});
	});

	it('does not submit when invalid prop remains true even if validate returns null', async () => {
		const submitSpy = vi.fn();
		const validateSpy = vi.fn(() => null);

		const { user } = await render(
			svelte`
				<script lang="ts">let { submitSpy, validateSpy } = $props();</script>
				<Form onsubmit={submitSpy}>
					<Field.Root name="name" invalid validate={validateSpy} validationMode="onChange">
						<Field.Control data-testid="name" />
						<Field.Error data-testid="name-error" />
					</Field.Root>
					<button type="submit">submit</button>
				</Form>
			`,
			{ props: { submitSpy, validateSpy } },
		);

		const input = screen.getByTestId('name');
		await user.click(input);
		await user.keyboard('o');

		expect(validateSpy.mock.calls.length).toBe(1);

		await user.click(screen.getByText('submit'));

		expect(submitSpy.mock.calls.length).toBe(0);
		expect(input).toHaveAttribute('aria-invalid', 'true');
	});

	describe('prop: noValidate', () => {
		it('should disable native validation if set to true (default)', async () => {
			await render(svelte`<Form data-testid="form" />`);
			expect(screen.getByTestId('form')).toHaveAttribute('novalidate');
		});

		it('should enable native validation if set to false', async () => {
			await render(svelte`<Form novalidate={false} data-testid="form" />`);
			expect(screen.getByTestId('form')).not.toHaveAttribute('novalidate');
		});
	});

	describe('prop: actionsRef', () => {
		// Svelte: React's `useImperativeHandle` clears the ref when the component unmounts.
		it('clears the ref on unmount', async () => {
			const actionsRef: { current: { validate: (name?: string) => void } | null } = {
				current: null,
			};
			const { unmount } = await render(
				svelte`
					<script lang="ts">
						let { actionsRef } = $props();
					</script>
					<Form {actionsRef} />
				`,
				{ props: { actionsRef } },
			);

			expect(actionsRef.current).not.toBe(null);
			unmount();
			expect(actionsRef.current).toBe(null);
		});

		it('validates the form when the `validate` method is called', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					const actionsRef: { current: { validate: (name?: string) => void } | null } = {
						current: null,
					};
				</script>
				<div>
					<Form {actionsRef}>
						<Field.Root name="username">
							<Field.Control defaultValue="" required />
							<Field.Error data-testid="error" />
						</Field.Root>
						<Field.Root name="quantity" validate={() => 'error'}>
							<NumberField.Root defaultValue={5}>
								<NumberField.Input />
							</NumberField.Root>
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
					<button type="button" onclick={() => actionsRef.current?.validate()}>validate</button>
				</div>
			`);

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(screen.getByText('validate'));

			await expect(screen.queryAllByTestId('error').length).toBe(2);
		});

		it('validates a field when the `validate` method is called with the field name', async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					const actionsRef: { current: { validate: (name?: string) => void } | null } = {
						current: null,
					};
				</script>
				<div>
					<Form {actionsRef}>
						<Field.Root name="username">
							<Field.Control defaultValue="" required />
							<Field.Error data-testid="error" />
						</Field.Root>
						<Field.Root name="quantity" validate={() => 'number field error'}>
							<NumberField.Root defaultValue={5}>
								<NumberField.Input />
							</NumberField.Root>
							<Field.Error data-testid="error" />
						</Field.Root>
						<button type="submit">submit</button>
					</Form>
					<button type="button" onclick={() => actionsRef.current?.validate('quantity')}>
						validate
					</button>
				</div>
			`);

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(screen.getByText('validate'));

			await expect(screen.queryByTestId('error')).toHaveTextContent('number field error');
		});

		// Svelte has no Strict Mode; the test still covers name, id and control replacement.
		it('targets only the current Strict Mode registration after name, id, and control replacement', async () => {
			const initialValidate = vi.fn(() => null);
			const renamedValidate = vi.fn(() => null);
			const replacementValidate = vi.fn(() => null);

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { initialValidate, renamedValidate, replacementValidate } = $props();
						const actionsRef: { current: { validate: (name?: string) => void } | null } = {
							current: null,
						};
						let step = $state(0);
						const visible = $derived(step !== 2);
						const name = $derived(step === 0 ? 'initial' : 'current');
						const validate = $derived(
							step === 0 ? initialValidate : step === 1 ? renamedValidate : replacementValidate,
						);
					</script>
					<Form {actionsRef}>
						{#if visible}
							{#key step}
								<Field.Root {name} {validate}>
									<Field.Control id={'control-' + step} />
								</Field.Root>
							{/key}
						{/if}
					</Form>
					<button type="button" onclick={() => (step = 1)}>Rename</button>
					<button type="button" onclick={() => (step = 2)}>Unmount</button>
					<button type="button" onclick={() => (step = 3)}>Replace</button>
					<button type="button" onclick={() => actionsRef.current?.validate('initial')}>
						Validate initial
					</button>
					<button type="button" onclick={() => actionsRef.current?.validate('current')}>
						Validate current
					</button>
				`,
				{ props: { initialValidate, renamedValidate, replacementValidate } },
			);

			await user.click(screen.getByRole('button', { name: 'Rename' }));
			await user.click(screen.getByRole('button', { name: 'Validate initial' }));
			await user.click(screen.getByRole('button', { name: 'Validate current' }));

			expect(initialValidate).not.toHaveBeenCalled();
			expect(renamedValidate).toHaveBeenCalledTimes(1);

			await user.click(screen.getByRole('button', { name: 'Unmount' }));
			await user.click(screen.getByRole('button', { name: 'Validate current' }));
			expect(renamedValidate).toHaveBeenCalledTimes(1);

			await user.click(screen.getByRole('button', { name: 'Replace' }));
			await user.click(screen.getByRole('button', { name: 'Validate current' }));

			expect(replacementValidate).toHaveBeenCalledTimes(1);
		});
	});
});
