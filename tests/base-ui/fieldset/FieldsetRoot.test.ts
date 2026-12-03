// Ported from mui/base-ui packages/react/src/fieldset/root/FieldsetRoot.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Fieldset } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	screen,
	svelte,
} from '../../utils/index.js';

describe('<Fieldset.Root />', () => {
	const { render } = createRenderer();

	describeConformance(Fieldset.Root, () => ({
		refInstanceof: window.HTMLFieldSetElement,
		render,
	}));

	it('sets the native disabled attribute', async () => {
		await render(svelte`
			<Fieldset.Root disabled data-testid="fieldset">
				<input />
			</Fieldset.Root>
		`);

		expect(screen.getByTestId('fieldset')).toHaveAttribute('disabled');
		expect(screen.getByRole('textbox')).toBeDisabled();
	});

	it('keeps nested fieldsets disabled when an ancestor fieldset is disabled', async () => {
		await render(svelte`
			<Fieldset.Root disabled>
				<Fieldset.Root>
					<Field.Root>
						<Field.Control data-testid="control" />
					</Field.Root>
				</Fieldset.Root>
			</Fieldset.Root>
		`);

		expect(screen.getByTestId('control')).toHaveAttribute('disabled');
	});

	it('updates nested disabled precedence in both directions', async () => {
		await render(svelte`
			<script lang="ts">
				let outerDisabled = $state(false);
				let innerDisabled = $state(true);
			</script>
			<Fieldset.Root disabled={outerDisabled}>
				<Fieldset.Root disabled={innerDisabled}>
					<Field.Root data-testid="root">
						<Field.Control data-testid="control" />
					</Field.Root>
				</Fieldset.Root>
			</Fieldset.Root>
			<button type="button" onclick={() => (outerDisabled = true)}>Disable outer</button>
			<button type="button" onclick={() => (innerDisabled = false)}>Enable inner</button>
			<button type="button" onclick={() => (outerDisabled = false)}>Enable outer</button>
		`);

		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
		fireEvent.click(screen.getByRole('button', { name: 'Disable outer' }));
		fireEvent.click(screen.getByRole('button', { name: 'Enable inner' }));
		expect(screen.getByTestId('control')).toBeDisabled();
		expect(screen.getByTestId('root')).toHaveAttribute('data-disabled');
		fireEvent.click(screen.getByRole('button', { name: 'Enable outer' }));
		expect(screen.getByTestId('control')).not.toBeDisabled();
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-disabled');
	});

	it('passes disabled to rendered Base UI roots', async () => {
		await render(svelte`
			<div>
				<Fieldset.Root disabled>
					{#snippet render(props)}<RadioGroup {...props} data-testid="radio-group" />{/snippet}
				</Fieldset.Root>
				<Fieldset.Root disabled>
					{#snippet render(props)}<CheckboxGroup {...props} />{/snippet}
					<Checkbox.Root name="apple" data-testid="checkbox" />
				</Fieldset.Root>
				<Fieldset.Root disabled>
					{#snippet render(props)}<Slider.Root {...props} defaultValue={50} />{/snippet}
					<Slider.Control data-testid="slider-control">
						<Slider.Track>
							<Slider.Thumb />
						</Slider.Track>
					</Slider.Control>
				</Fieldset.Root>
			</div>
		`);

		expect(screen.getByTestId('radio-group')).toHaveAttribute('aria-disabled', 'true');
		expect(screen.getByTestId('checkbox')).toHaveAttribute('data-disabled');
		expect(screen.getByTestId('slider-control')).toHaveAttribute('data-disabled');
	});
});
