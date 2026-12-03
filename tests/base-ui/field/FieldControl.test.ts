// Ported from mui/base-ui packages/react/src/field/control/FieldControl.test.tsx @ v1.9.0
// React's `onChange` on a text input is the DOM `input` event, so `fireEvent.change` is
// `fireEvent.input` here. Render counts become calls of a `render` snippet that reads its props:
// Svelte re-runs that expression only when the props it was given change.
import { expect, vi, describe, it } from 'vitest';
import { Field } from '../../../src/index.js';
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

describe('<Field.Control />', () => {
	const { render } = createRenderer();
	const { render: renderNonStrict } = createRenderer({ strict: false });

	describeConformance(Field.Control, () => ({
		refInstanceof: window.HTMLInputElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Field.Root><Part {...partProps} bind:ref /></Field.Root>
		`,
	}));

	it('avoids rerendering for uncontrolled input changes', async () => {
		const renderCountRef = { current: 0 };
		const count = (_props: unknown) => {
			renderCountRef.current += 1;
			return '';
		};

		// Count renders of Field.Control itself: the render function runs every time it renders.
		await renderNonStrict(
			svelte`
				<script lang="ts">let { count } = $props();</script>
				<Field.Root>
					<Field.Control data-testid="control">
						{#snippet render(props)}{count(props)}<input {...props} />{/snippet}
					</Field.Control>
				</Field.Root>
			`,
			{ props: { count } },
		);

		const control = screen.getByTestId('control');
		const initialRenderCount = renderCountRef.current;

		fireEvent.input(control, { target: { value: 'a' } });
		const afterFirstChange = renderCountRef.current;

		fireEvent.input(control, { target: { value: 'ab' } });
		fireEvent.input(control, { target: { value: 'abc' } });

		expect(renderCountRef.current).toBe(afterFirstChange);
		expect(afterFirstChange).toBeLessThanOrEqual(initialRenderCount + 1);
	});

	it('renders once per keystroke for controlled input changes', async () => {
		const renderCountRef = { current: 0 };
		const count = (_props: unknown) => {
			renderCountRef.current += 1;
			return '';
		};

		await renderNonStrict(
			svelte`
				<script lang="ts">
					let { count } = $props();
					let value = $state('');
				</script>
				<Field.Root>
					<Field.Control data-testid="control" {value} onValueChange={(next) => (value = next)}>
						{#snippet render(props)}{count(props)}<input {...props} />{/snippet}
					</Field.Control>
				</Field.Root>
			`,
			{ props: { count } },
		);

		const control = screen.getByTestId('control');

		// The first keystroke also flips dirty and filled, so measure the steady state after it.
		fireEvent.input(control, { target: { value: 'a' } });
		const settledRenderCount = renderCountRef.current;

		fireEvent.input(control, { target: { value: 'ab' } });
		fireEvent.input(control, { target: { value: 'abc' } });

		// The controlled echo must not schedule a second render per keystroke.
		expect(renderCountRef.current).toBe(settledRenderCount + 2);
	});

	it('validates once when changed by the user', async () => {
		const validate = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { validate } = $props();</script>
				<Field.Root validationMode="onChange" {validate}>
					<Field.Control />
				</Field.Root>
			`,
			{ props: { validate } },
		);

		fireEvent.input(screen.getByRole('textbox'), { target: { value: 'a' } });

		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe('a');
	});

	it('validates once when a controlled value is changed by the user', async () => {
		const validate = vi.fn(() => null);

		await render(
			svelte`
				<script lang="ts">
					let { validate } = $props();
					let value = $state('');
				</script>
				<Field.Root validationMode="onChange" {validate}>
					<Field.Control {value} onValueChange={(next) => (value = next)} />
				</Field.Root>
			`,
			{ props: { validate } },
		);

		fireEvent.input(screen.getByRole('textbox'), { target: { value: 'a' } });

		expect(validate).toHaveBeenCalledTimes(1);
	});

	it('clears dirty state when a numeric controlled value returns to its initial value', async () => {
		await render(svelte`
			<script lang="ts">
				let value = $state(5);
			</script>
			<Field.Root data-testid="root">
				<Field.Control {value} onValueChange={(next) => (value = Number(next))} />
			</Field.Root>
		`);

		const root = screen.getByTestId('root');
		const control = screen.getByRole('textbox');

		expect(root).not.toHaveAttribute('data-dirty');

		fireEvent.input(control, { target: { value: '56' } });

		expect(root).toHaveAttribute('data-dirty', '');

		fireEvent.input(control, { target: { value: '5' } });

		expect(root).not.toHaveAttribute('data-dirty');
	});

	it('syncs state and validates when the controlled value changes programmatically', async () => {
		const validate = vi.fn((_value: unknown) => null);

		await render(
			svelte`
				<script lang="ts">
					let { validate } = $props();
					let value = $state('');
				</script>
				<Field.Root data-testid="root" validationMode="onChange" {validate}>
					<Field.Control {value} onValueChange={(next) => (value = next)} />
					<button type="button" onclick={() => (value = 'external')}>set</button>
				</Field.Root>
			`,
			{ props: { validate } },
		);

		fireEvent.click(screen.getByRole('button'));

		const root = screen.getByTestId('root');

		expect(root).toHaveAttribute('data-filled', '');
		expect(root).toHaveAttribute('data-dirty', '');
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe('external');
	});

	it('validates the final controlled value when it is normalized on blur', async () => {
		const validate = vi.fn((value) => (String(value).includes('@') ? null : 'Invalid email'));

		await render(
			svelte`
				<script lang="ts">
					let { validate } = $props();
					let value = $state('');
				</script>
				<Field.Root validationMode="onBlur" {validate}>
					<Field.Control
						{value}
						onValueChange={(next) => (value = next)}
						onblur={() => (value = value.trim())}
					/>
					<Field.Error />
				</Field.Root>
			`,
			{ props: { validate } },
		);

		const control = screen.getByRole('textbox');
		fireEvent.input(control, { target: { value: 'foo ' } });
		fireEvent.blur(control);

		await flushMicrotasks();

		expect(validate.mock.lastCall?.[0]).toBe('foo');
		expect(screen.getByText('Invalid email')).toBeInTheDocument();
	});

	it('keeps the final async validation when a controlled value is normalized on blur', async () => {
		const resolvers: Record<string, (value: string | null) => void> = {};
		const validate = vi.fn(
			(value) =>
				new Promise<string | null>((resolve) => {
					resolvers[String(value)] = resolve;
				}),
		);

		await render(
			svelte`
				<script lang="ts">
					let { validate } = $props();
					let value = $state('');
				</script>
				<Field.Root validationMode="onBlur" {validate}>
					<Field.Control
						{value}
						onValueChange={(next) => (value = next)}
						onblur={() => (value = value.trim())}
					/>
					<Field.Error />
				</Field.Root>
			`,
			{ props: { validate } },
		);

		const control = screen.getByRole('textbox');
		fireEvent.input(control, { target: { value: 'foo ' } });
		fireEvent.blur(control);

		await flushMicrotasks();

		expect(validate).toHaveBeenCalledTimes(2);
		expect(validate.mock.lastCall?.[0]).toBe('foo');

		resolvers.foo('Invalid email');
		await flushMicrotasks();

		expect(screen.getByText('Invalid email')).toBeInTheDocument();

		resolvers['foo ']('Stale error');
		await flushMicrotasks();

		expect(screen.getByText('Invalid email')).toBeInTheDocument();
	});

	it('does not validate when a controlled value is reset to the initial value on blur', async () => {
		await render(svelte`
			<script lang="ts">
				let value = $state('');
			</script>
			<Field.Root validationMode="onBlur">
				<Field.Control
					required
					{value}
					onValueChange={(next) => (value = next)}
					onblur={() => (value = '')}
				/>
				<Field.Error match="valueMissing">Required</Field.Error>
			</Field.Root>
		`);

		const control = screen.getByRole('textbox');
		fireEvent.input(control, { target: { value: 'foo' } });
		fireEvent.blur(control);

		await flushMicrotasks();

		expect(screen.queryByText('Required')).toBe(null);
	});

	it('sets filled state on mount when the control is prefilled', async () => {
		await render(svelte`
			<Field.Root data-testid="root">
				<Field.Control defaultValue="foo" />
			</Field.Root>
		`);

		expect(screen.getByTestId('root')).toHaveAttribute('data-filled', '');
	});

	it('does not set filled state on mount for an empty controlled value', async () => {
		await render(svelte`
			<Field.Root data-testid="root">
				<Field.Control value="" onValueChange={() => {}} />
			</Field.Root>
		`);

		expect(screen.getByTestId('root')).not.toHaveAttribute('data-filled');
	});

	it('clears filled state when a controlled control remounts empty', async () => {
		await render(svelte`
			<script lang="ts">
				let empty = $state(false);
			</script>
			<Field.Root data-testid="root">
				{#key empty}
					<Field.Control value={empty ? '' : 'value'} onValueChange={() => {}} />
				{/key}
				<button type="button" onclick={() => (empty = true)}>clear</button>
			</Field.Root>
		`);

		const root = screen.getByTestId('root');
		expect(root).toHaveAttribute('data-filled', '');

		fireEvent.click(screen.getByRole('button'));

		expect(root).not.toHaveAttribute('data-filled');
	});

	it('clears filled state when an uncontrolled control remounts empty', async () => {
		await render(svelte`
			<script lang="ts">
				let empty = $state(false);
			</script>
			<Field.Root data-testid="root">
				{#key empty}
					<Field.Control defaultValue={empty ? '' : 'value'} />
				{/key}
				<button type="button" onclick={() => (empty = true)}>clear</button>
			</Field.Root>
		`);

		const root = screen.getByTestId('root');
		expect(root).toHaveAttribute('data-filled', '');

		fireEvent.click(screen.getByRole('button'));

		expect(root).not.toHaveAttribute('data-filled');
	});

	it('forwards a changing defaultValue without warning', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { defaultValue } = $props();</script>
					<Field.Root data-testid="root">
						<Field.Control {defaultValue} />
					</Field.Root>
				`,
				{ props: { defaultValue: '' } },
			);

			const root = screen.getByTestId('root');
			expect(root).not.toHaveAttribute('data-filled');

			await setProps({ defaultValue: 'value' });

			expect(screen.getByRole('textbox')).toHaveValue('value');
			expect(root).toHaveAttribute('data-filled', '');
			expect(errorSpy).not.toHaveBeenCalled();
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('keeps filled state from the edited value when defaultValue changes', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { defaultValue } = $props();</script>
				<Field.Root data-testid="root">
					<Field.Control {defaultValue} />
				</Field.Root>
			`,
			{ props: { defaultValue: '' } },
		);

		const root = screen.getByTestId('root');
		const input = screen.getByRole('textbox');
		fireEvent.input(input, { target: { value: 'typed' } });
		expect(root).toHaveAttribute('data-filled', '');

		await setProps({ defaultValue: 'next' });
		await setProps({ defaultValue: '' });

		expect(input).toHaveValue('typed');
		expect(root).toHaveAttribute('data-filled', '');
	});

	it('sets filled state from a controlled value on a custom element', async () => {
		await render(svelte`
			<Field.Root data-testid="root">
				<Field.Control value="value" onValueChange={() => {}} render="div" />
			</Field.Root>
		`);

		expect(screen.getByTestId('root')).toHaveAttribute('data-filled', '');
	});

	it('does not validate when the change is canceled', async () => {
		const validate = vi.fn(() => null);

		await render(
			svelte`
				<script lang="ts">let { validate } = $props();</script>
				<Field.Root validationMode="onChange" {validate}>
					<Field.Control onValueChange={(value, details) => details.cancel()} />
				</Field.Root>
			`,
			{ props: { validate } },
		);

		fireEvent.input(screen.getByRole('textbox'), { target: { value: 'a' } });

		expect(validate).not.toHaveBeenCalled();
	});

	it('keeps the controlled value in the input when the change is canceled', async () => {
		await render(svelte`
			<script lang="ts">let value = $state('initial');</script>
			<Field.Root>
				<Field.Control bind:value onValueChange={(next, details) => details.cancel()} />
			</Field.Root>
		`);

		const control = screen.getByRole<HTMLInputElement>('textbox');
		fireEvent.input(control, { target: { value: 'typed' } });

		expect(control).toHaveValue('initial');
	});

	it('does not clear errors or validate when change is prevented', async () => {
		const validate = vi.fn();
		const handleValueChange = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { validate, handleValueChange } = $props();</script>
				<Form errors={{ message: 'Server error' }}>
					<Field.Root name="message" validationMode="onChange" {validate}>
						<Field.Control onValueChange={handleValueChange} />
						<Field.Error />
					</Field.Root>
				</Form>
			`,
			{ props: { validate, handleValueChange } },
		);

		const control = screen.getByRole<HTMLInputElement>('textbox');
		control.addEventListener('input', (event) => event.preventDefault(), {
			capture: true,
			once: true,
		});
		fireEvent.input(control, { cancelable: true, target: { value: 'a' } });

		expect(handleValueChange).toHaveBeenCalledTimes(1);
		expect(validate).not.toHaveBeenCalled();
		expect(screen.getByText('Server error')).toBeInTheDocument();
	});

	it.skipIf(isJSDOM)('validates once when Enter implicitly submits a form', async () => {
		// Real browser input is needed: implicit form submission on Enter is browser behavior.
		const { userEvent: user } = await import('vitest/browser');
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn((event: Event) => event.preventDefault());

		await render(
			svelte`
				<script lang="ts">let { validate, handleSubmit } = $props();</script>
				<Form onsubmit={handleSubmit}>
					<Field.Root {validate}>
						<Field.Control defaultValue="a" />
					</Field.Root>
					<button type="submit">submit</button>
				</Form>
			`,
			{ props: { validate, handleSubmit } },
		);

		const control = screen.getByRole<HTMLInputElement>('textbox');

		await act(() => user.type(control, '[Enter]'));

		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).toHaveBeenCalledTimes(1);
	});

	it.skipIf(isJSDOM)('validates when Enter does not implicitly submit the form', async () => {
		// Real browser input is needed: implicit form submission on Enter is browser behavior.
		const { userEvent: user } = await import('vitest/browser');
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { validate, handleSubmit } = $props();</script>
				<Form onsubmit={handleSubmit}>
					<Field.Root {validate}>
						<Field.Control defaultValue="a" />
					</Field.Root>
					<input />
				</Form>
			`,
			{ props: { validate, handleSubmit } },
		);

		const control = screen.getByDisplayValue<HTMLInputElement>('a');

		await act(() => user.type(control, '[Enter]'));

		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it.skipIf(isJSDOM)(
		'validates when a disabled submit button blocks implicit submission',
		async () => {
			// Real browser input is needed: implicit form submission on Enter is browser behavior.
			const { userEvent: user } = await import('vitest/browser');
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { validate, handleSubmit } = $props();</script>
					<Form onsubmit={handleSubmit}>
						<Field.Root {validate}>
							<Field.Control defaultValue="a" />
						</Field.Root>
						<button type="submit" disabled>submit</button>
					</Form>
				`,
				{ props: { validate, handleSubmit } },
			);

			const control = screen.getByRole<HTMLInputElement>('textbox');

			await act(() => user.type(control, '[Enter]'));

			expect(validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).not.toHaveBeenCalled();
		},
	);

	it('validates the latest value when Enter does not submit the form', async () => {
		const validate = vi.fn((_value: unknown) => null);

		await render(
			svelte`
				<script lang="ts">
					let { validate } = $props();
					let value = $state('a');
				</script>
				<Form onkeydown={() => (value = '')}>
					<Field.Root {validate}>
						<Field.Control {value} onValueChange={(next) => (value = next)} />
					</Field.Root>
					<input />
				</Form>
			`,
			{ props: { validate } },
		);

		const control = screen.getByDisplayValue<HTMLInputElement>('a');
		await act(() => control.focus());
		fireEvent.keyDown(control, { key: 'Enter' });

		await waitFor(() => {
			expect(validate).toHaveBeenCalledTimes(1);
		});

		expect(validate.mock.lastCall?.[0]).toBe('');
	});

	it('validates when Enter is pressed outside a form', async () => {
		const validate = vi.fn(() => null);

		await render(
			svelte`
				<script lang="ts">let { validate } = $props();</script>
				<Field.Root {validate}>
					<Field.Control defaultValue="a" />
				</Field.Root>
			`,
			{ props: { validate } },
		);

		const control = screen.getByRole('textbox');
		await act(() => control.focus());
		fireEvent.keyDown(control, { key: 'Enter' });

		expect(validate).toHaveBeenCalledTimes(1);
	});

	it('shows a required error when a prefilled value is cleared', async () => {
		await render(svelte`
			<Field.Root validationMode="onChange">
				<Field.Control data-testid="control" defaultValue="value" required />
				<Field.Error match="valueMissing">Required</Field.Error>
			</Field.Root>
		`);

		const control = screen.getByTestId('control');

		fireEvent.input(control, { target: { value: '' } });

		expect(control).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('Required')).toBeInTheDocument();
	});

	describe('[data-focused]', () => {
		const Controls = svelte`
			<script lang="ts">
				let { firstMounted = true, firstDisabled = false } = $props();
			</script>
			<Field.Root data-testid="root">
				<Field.Label data-testid="label">Name</Field.Label>
				{#if firstMounted}<Field.Control data-testid="first" disabled={firstDisabled} />{/if}
			</Field.Root>
			<button type="button" data-testid="outside"></button>
		`;

		it('is removed when the focused control becomes disabled', async () => {
			const { setProps } = await render(Controls, {
				props: { firstMounted: true, firstDisabled: false },
			});

			const control = screen.getByTestId('first');
			await act(() => {
				control.focus();
			});

			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			expect(control).toHaveAttribute('data-focused', '');

			await setProps({ firstDisabled: true });

			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			expect(control).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('label')).not.toHaveAttribute('data-focused');
		});

		it('is removed when the field root becomes disabled', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { disabled = false } = $props();</script>
					<Field.Root data-testid="root" {disabled}>
						<Field.Control data-testid="control" />
					</Field.Root>
				`,
				{ props: { disabled: false } },
			);

			await act(() => {
				screen.getByTestId('control').focus();
			});
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

			await setProps({ disabled: true });

			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		});

		it('can be re-acquired after the control is re-enabled', async () => {
			const { setProps } = await render(Controls, {
				props: { firstMounted: true, firstDisabled: false },
			});

			const control = screen.getByTestId('first');
			await act(() => {
				control.focus();
			});
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

			await setProps({ firstDisabled: true });
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');

			// Browsers move focus off a disabled control; jsdom leaves it as the active element.
			await act(() => {
				screen.getByTestId('outside').focus();
			});

			await setProps({ firstDisabled: false });
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');

			await act(() => {
				control.focus();
			});
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		});

		it('is removed when the focused control unmounts', async () => {
			const { setProps } = await render(Controls, {
				props: { firstMounted: true, firstDisabled: false },
			});

			await act(() => {
				screen.getByTestId('first').focus();
			});

			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');

			await setProps({ firstMounted: false });

			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('label')).not.toHaveAttribute('data-focused');
		});
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils (server-compiled
	// components plus hydrate). Unskip when it lands.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('should sync focused state when autoFocus is used with SSR', async () => {
		vi.spyOn(console, 'error')
			.mockName('console.error')
			.mockImplementation(() => {});

		const { hydrate } = renderToString(svelte`
			<Field.Root data-testid="root">
				<Field.Label data-testid="label">Name</Field.Label>
				<Field.Control autofocus />
			</Field.Root>
		`);

		const control = screen.getByRole('textbox');
		expect(control).toHaveAttribute('autofocus');

		// Simulate focused by browser before hydration
		control.focus();
		expect(control).toBe(document.activeElement);

		hydrate();

		expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		expect(control).toHaveAttribute('data-focused', '');
		expect(screen.getByText('Name')).toHaveAttribute('data-focused', '');
	});

	describe('id', () => {
		it('updates the label association when the control is swapped', async () => {
			await renderNonStrict(svelte`
				<script lang="ts">
					let controlKey = $state('a');
				</script>
				<Field.Root>
					<Field.Label data-testid="label">Label</Field.Label>
					{#key controlKey}
						<Field.Control id={controlKey} />
					{/key}
				</Field.Root>
				<button onclick={() => (controlKey = 'b')}>swap</button>
			`);

			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'a');
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');

			fireEvent.click(screen.getByRole('button'));

			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'b');
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
		});
	});
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped test above
// calls it.
function renderToString(
	_component: unknown,
	_options?: unknown,
): { hydrate: () => void; container: HTMLElement } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
