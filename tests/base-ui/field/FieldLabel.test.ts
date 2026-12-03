// Ported from mui/base-ui packages/react/src/field/label/FieldLabel.test.tsx @ v1.9.0
// Not ported: "does not warn when the render function returns no element" (a React component that
// returns null; a Svelte render snippet always draws its own markup).
import { expect, describe, it, vi } from 'vitest';
import { Field } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Field.Label />', () => {
	const { render } = createRenderer();
	const { render: renderNonStrict } = createRenderer({ strict: false });

	describeConformance(Field.Label, () => ({
		refInstanceof: window.HTMLLabelElement,
		testRenderPropWith: 'label',
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Field.Root><Part {...partProps} bind:ref /></Field.Root>
		`,
	}));

	it('should set htmlFor referencing the control automatically', async () => {
		await render(svelte`
			<Field.Root data-testid="field">
				<Field.Control />
				<Field.Label data-testid="label">Label</Field.Label>
			</Field.Root>
		`);

		expect(screen.getByTestId('label')).toHaveAttribute('for', screen.getByRole('textbox').id);
	});

	// Svelte-only: Svelte's `id` attribute type takes `null`, which useLabelableId reads as a
	// control named by `aria-labelledby`.
	it('leaves htmlFor off for a control whose id is null', async () => {
		await render(svelte`
			<Field.Root>
				<Field.Control id={null} aria-labelledby="other" />
				<Field.Label data-testid="label">Label</Field.Label>
			</Field.Root>
		`);

		expect(screen.getByTestId('label')).not.toHaveAttribute('for');
	});

	it('when nativeLabel={false}, clicking focuses the associated control', async () => {
		const { user } = await render(svelte`
			<Field.Root>
				<Field.Control data-testid="control" />
				<Field.Label nativeLabel={false} render="div" data-testid="label">
					Label
				</Field.Label>
			</Field.Root>
		`);

		const label = screen.getByTestId('label');
		const control = screen.getByTestId('control');

		expect(label).not.toHaveAttribute('for');

		await user.click(label);
		expect(control).toHaveFocus();
	});

	describe('control selection', () => {
		const Fields = svelte`
			<script lang="ts">
				let { first = true, second = true } = $props();
			</script>
			<Field.Root>
				{#if first}<Field.Control id="a" />{/if}
				{#if second}<Field.Control id="b" />{/if}
				<Field.Label data-testid="label">Label</Field.Label>
			</Field.Root>
		`;

		it('keeps the selected control id when another control unmounts', async () => {
			const { setProps } = await renderNonStrict(Fields, {
				props: { first: true, second: true },
			});

			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');

			await setProps({ second: false });

			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');
		});

		it('falls over to the remaining control when the selected one unmounts', async () => {
			const { setProps } = await renderNonStrict(Fields, {
				props: { first: true, second: true },
			});

			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');

			await setProps({ first: false });

			expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
		});
	});

	it('reflects the disabled state from Field.Item', async () => {
		await render(svelte`
			<Field.Root>
				<Field.Item disabled>
					<Field.Label data-testid="label">Label</Field.Label>
				</Field.Item>
			</Field.Root>
		`);

		expect(screen.getByTestId('label')).toHaveAttribute('data-disabled');
	});

	describe('dev warnings', () => {
		it('does not warn by default', async () => {
			const errorSpy = vi
				.spyOn(console, 'error')
				.mockName('console.error')
				.mockImplementation(() => {});

			await render(svelte`
				<Field.Root>
					<Field.Control />
					<Field.Label>Label</Field.Label>
				</Field.Root>
			`);

			expect(errorSpy).not.toHaveBeenCalled();
			errorSpy.mockRestore();
		});

		it('errors if nativeLabel=true but ref is not a label', async () => {
			const errorSpy = vi
				.spyOn(console, 'error')
				.mockName('console.error')
				.mockImplementation(() => {});

			try {
				await render(svelte`
					<Field.Root>
						<Field.Control />
						<Field.Label nativeLabel render="div">
							Label
						</Field.Label>
					</Field.Root>
				`);

				expect(errorSpy).toHaveBeenCalledTimes(1);
				expect(errorSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						'Base UI: <Field.Label> expected a <label> element because the `nativeLabel` prop is true. ' +
							'Rendering a non-<label> disables native label association, so `htmlFor` will not ' +
							'work. Use a real <label> in the `render` prop, or set `nativeLabel` to `false`.',
					),
				);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it('errors if nativeLabel=false but ref is a label', async () => {
			const errorSpy = vi
				.spyOn(console, 'error')
				.mockName('console.error')
				.mockImplementation(() => {});

			try {
				await render(svelte`
					<Field.Root>
						<Field.Control />
						<Field.Label nativeLabel={false}>Label</Field.Label>
					</Field.Root>
				`);

				expect(errorSpy).toHaveBeenCalledTimes(1);
				expect(errorSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						'Base UI: <Field.Label> expected a non-<label> element because the `nativeLabel` prop is false. ' +
							'Rendering a <label> assumes native label behavior while Base UI treats it as ' +
							'non-native, which can cause unexpected pointer behavior. Use a non-<label> in the ' +
							'`render` prop, or set `nativeLabel` to `true`.',
					),
				);
			} finally {
				errorSpy.mockRestore();
			}
		});
	});
});
