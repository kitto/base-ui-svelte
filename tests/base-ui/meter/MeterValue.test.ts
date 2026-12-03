// Ported from mui/base-ui packages/react/src/meter/value/MeterValue.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Meter } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Meter.Value />', () => {
	const { render } = createRenderer();

	describeConformance(Meter.Value, () => ({
		render,
		refInstanceof: window.HTMLSpanElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Meter.Root value={30}><Part {...partProps} bind:ref /></Meter.Root>
		`,
	}));

	describe('prop: children', () => {
		it('renders the value when children is not provided', async () => {
			await render(svelte`
				<Meter.Root value={30}>
					<Meter.Value data-testid="value" />
				</Meter.Root>
			`);

			const value = screen.getByTestId('value');
			expect(value.textContent).toBe((0.3).toLocaleString(undefined, { style: 'percent' }));
		});

		it('renders a formatted value when a format is provided', async () => {
			const format: Intl.NumberFormatOptions = {
				style: 'currency',
				currency: 'USD',
			};
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}

			await render(
				svelte`
					<script lang="ts">let { format } = $props();</script>
					<Meter.Root value={30} {format}>
						<Meter.Value data-testid="value" />
					</Meter.Root>
				`,
				{ props: { format } },
			);

			const value = screen.getByTestId('value');
			expect(value.textContent).toBe(formatValue(30));
		});

		// Svelte: the render function is a children snippet with the same two arguments.
		it('accepts a render function', async () => {
			const renderSpy = vi.fn();
			const format: Intl.NumberFormatOptions = {
				style: 'currency',
				currency: 'USD',
			};
			function formatValue(v: number) {
				return new Intl.NumberFormat(undefined, format).format(v);
			}
			await render(
				svelte`
					<script lang="ts">let { format, renderSpy } = $props();</script>
					<Meter.Root value={30} {format}>
						<Meter.Value data-testid="value">
							{#snippet children(formattedValue, value)}{renderSpy(formattedValue, value)}{/snippet}
						</Meter.Value>
					</Meter.Root>
				`,
				{ props: { format, renderSpy } },
			);
			expect(renderSpy.mock.lastCall?.[0]).toEqual(formatValue(30));
			expect(renderSpy.mock.lastCall?.[1]).toEqual(30);
		});

		it('passes updated arguments to the render function when value changes', async () => {
			const renderSpy = vi.fn();

			const { setProps } = await render(
				svelte`
					<script lang="ts">let { value, renderSpy } = $props();</script>
					<Meter.Root {value}>
						<Meter.Value>
							{#snippet children(formattedValue, rawValue)}{renderSpy(formattedValue, rawValue)}{/snippet}
						</Meter.Value>
					</Meter.Root>
				`,
				{ props: { value: 30, renderSpy } },
			);

			expect(renderSpy.mock.lastCall?.[0]).toEqual(
				(0.3).toLocaleString(undefined, { style: 'percent' }),
			);
			expect(renderSpy.mock.lastCall?.[1]).toEqual(30);

			await setProps({ value: 60 });

			expect(renderSpy.mock.lastCall?.[0]).toEqual(
				(0.6).toLocaleString(undefined, { style: 'percent' }),
			);
			expect(renderSpy.mock.lastCall?.[1]).toEqual(60);
		});
	});
});
