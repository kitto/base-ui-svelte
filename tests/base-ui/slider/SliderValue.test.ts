// Ported from mui/base-ui packages/react/src/slider/value/SliderValue.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Slider } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Slider.Value />', () => {
	const { render } = createRenderer();

	describeConformance(Slider.Value, () => ({
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
			</script>
			<Slider.Root>
				<Part {...partProps} bind:ref />
			</Slider.Root>
		`,
		refInstanceof: window.HTMLOutputElement,
	}));

	it('renders a single value', async () => {
		await render(
			svelte`
					<Slider.Root defaultValue={40}>
						<Slider.Value data-testid="output" />
					</Slider.Root>
			`,
		);

		const sliderValue = screen.getByTestId('output');

		expect(sliderValue).toHaveTextContent('40');
	});

	it('renders a range', async () => {
		await render(
			svelte`
					<Slider.Root defaultValue={[40, 65]}>
						<Slider.Value data-testid="output" />
					</Slider.Root>
			`,
		);

		const sliderValue = screen.getByTestId('output');

		expect(sliderValue).toHaveTextContent('40 – 65');
	});

	it('associates the output with every thumb input', async () => {
		await render(
			svelte`
					<Slider.Root defaultValue={[40, 65]}>
						<Slider.Value data-testid="output" />
						<Slider.Control>
							<Slider.Thumb index={0} />
							<Slider.Thumb index={1} />
						</Slider.Control>
					</Slider.Root>
			`,
		);

		const thumbIds = screen.getAllByRole('slider').map((thumb) => thumb.id);

		expect(thumbIds).not.toContain('');
		expect(new Set(thumbIds).size).toBe(thumbIds.length);
		expect(screen.getByTestId('output')).toHaveAttribute('for', thumbIds.join(' '));
	});

	it('renders all thumb values', async () => {
		await render(
			svelte`
					<Slider.Root defaultValue={[40, 60, 80, 95]}>
						<Slider.Value data-testid="output" />
					</Slider.Root>
			`,
		);

		const sliderValue = screen.getByTestId('output');

		expect(sliderValue).toHaveTextContent('40 – 60 – 80 – 95');
	});

	it('recomputes the formatted output when the format option changes', async () => {
		function formatValue(v: number, format?: Intl.NumberFormatOptions) {
			return new Intl.NumberFormat(undefined, format).format(v);
		}

		const { setProps } = await render(
			svelte`
					<script lang="ts">let { format } = $props();</script>
					<Slider.Root defaultValue={40} {format}>
						<Slider.Value data-testid="output" />
					</Slider.Root>
			`,
			{ props: { format: undefined } },
		);

		expect(screen.getByTestId('output').textContent).toBe(formatValue(40));

		await setProps({ format: { style: 'currency', currency: 'USD' } });

		expect(screen.getByTestId('output').textContent).toBe(
			formatValue(40, { style: 'currency', currency: 'USD' }),
		);
	});

	describe('prop: children', () => {
		it('accepts a render function', async () => {
			const format: Intl.NumberFormatOptions = {
				style: 'currency',
				currency: 'USD',
			};
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}
			const renderSpy = vi.fn();
			await render(
				svelte`
						<script lang="ts">let { format, renderSpy } = $props();</script>
						{#snippet output(formattedValues, values)}{renderSpy(formattedValues, values)}{/snippet}
						<Slider.Root defaultValue={[40, 60]} {format}>
							<Slider.Value data-testid="output" children={output} />
						</Slider.Root>
				`,
				{ props: { format, renderSpy } },
			);

			expect(renderSpy.mock.lastCall?.[0]).toEqual([formatValue(40), formatValue(60)]);
			expect(renderSpy.mock.lastCall?.[1]).toEqual([40, 60]);
		});
	});
});
