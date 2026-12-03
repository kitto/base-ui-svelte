// Ported from mui/base-ui packages/react/src/progress/value/ProgressValue.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Progress } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Progress.Value />', () => {
	const { render } = createRenderer();

	describeConformance(Progress.Value, () => ({
		render,
		refInstanceof: window.HTMLSpanElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Progress.Root value={40}><Part {...partProps} bind:ref /></Progress.Root>
		`,
	}));

	describe('prop: children', () => {
		it('renders the value when children is not provided', async () => {
			await render(svelte`
				<Progress.Root value={30}>
					<Progress.Value data-testid="value" />
				</Progress.Root>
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
					<Progress.Root value={30} {format}>
						<Progress.Value data-testid="value" />
					</Progress.Root>
				`,
				{ props: { format } },
			);

			const value = screen.getByTestId('value');
			expect(value.textContent).toBe(formatValue(30));
		});

		// Svelte: the render function is a children snippet with the same two arguments.
		describe('it accepts a render function', () => {
			it('numerical value', async () => {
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
						<Progress.Root value={30} {format}>
							<Progress.Value data-testid="value">
								{#snippet children(formattedValue, value)}{renderSpy(formattedValue, value)}{/snippet}
							</Progress.Value>
						</Progress.Root>
					`,
					{ props: { format, renderSpy } },
				);
				expect(renderSpy.mock.lastCall?.[0]).toEqual(formatValue(30));
				expect(renderSpy.mock.lastCall?.[1]).toEqual(30);
			});

			it.each([null, Number.NaN])('indeterminate value %s', async (value) => {
				const renderSpy = vi.fn();
				const format: Intl.NumberFormatOptions = {
					style: 'currency',
					currency: 'USD',
				};
				await render(
					svelte`
						<script lang="ts">let { format, renderSpy, value } = $props();</script>
						<Progress.Root {value} {format}>
							<Progress.Value data-testid="value">
								{#snippet children(formattedValue, rawValue)}{renderSpy(formattedValue, rawValue)}{/snippet}
							</Progress.Value>
						</Progress.Root>
					`,
					{ props: { format, renderSpy, value } },
				);
				expect(renderSpy.mock.lastCall?.[0]).toEqual('indeterminate');
				expect(renderSpy.mock.lastCall?.[1]).toEqual(value);
			});
		});
	});
});
