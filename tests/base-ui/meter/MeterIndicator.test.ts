// Ported from mui/base-ui packages/react/src/meter/indicator/MeterIndicator.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Meter } from '../../../src/index.js';
import { createRenderer, describeConformance, isJSDOM, screen, svelte } from '../../utils/index.js';

// As `toHaveComputedStyle` in @mui/internal-test-utils.
function expectComputedStyle(element: HTMLElement, expected: Record<string, string>) {
	const computed = getComputedStyle(element) as unknown as Record<string, string>;
	for (const [key, value] of Object.entries(expected)) {
		expect(computed[key]).toBe(value);
	}
}

describe('<Meter.Indicator />', () => {
	const { render } = createRenderer();

	describeConformance(Meter.Indicator, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Meter.Root value={30}><Part {...partProps} bind:ref /></Meter.Root>
		`,
	}));

	describe('value bounds', () => {
		it('clamps the width to 100% when the value exceeds max', async () => {
			await render(svelte`
				<Meter.Root value={150}>
					<Meter.Track>
						<Meter.Indicator data-testid="indicator" />
					</Meter.Track>
				</Meter.Root>
			`);

			expect(screen.getByTestId('indicator').style.width).toBe('100%');
		});

		it('clamps the width to 0% when the value is below min', async () => {
			await render(svelte`
				<Meter.Root value={-10}>
					<Meter.Track>
						<Meter.Indicator data-testid="indicator" />
					</Meter.Track>
				</Meter.Root>
			`);

			expect(screen.getByTestId('indicator').style.width).toBe('0%');
		});

		it('produces a finite width when min equals max', async () => {
			await render(svelte`
				<Meter.Root value={5} min={5} max={5}>
					<Meter.Track>
						<Meter.Indicator data-testid="indicator" />
					</Meter.Track>
				</Meter.Root>
			`);

			expect(screen.getByTestId('indicator').style.width).toBe('0%');
		});
	});

	describe.skipIf(isJSDOM)('internal styles', () => {
		// oxlint-disable-next-line vitest/expect-expect -- asserts in expectComputedStyle, as upstream
		it('sets positioning styles', async () => {
			await render(svelte`
				<Meter.Root value={33} style={{ width: '100px' }}>
					<Meter.Track>
						<Meter.Indicator data-testid="indicator" />
					</Meter.Track>
				</Meter.Root>
			`);

			const indicator = screen.getByTestId('indicator');

			expectComputedStyle(indicator, {
				left: '0px',
				width: '33px',
			});
		});

		// oxlint-disable-next-line vitest/expect-expect -- asserts in expectComputedStyle, as upstream
		it('sets zero width when value is 0', async () => {
			await render(svelte`
				<Meter.Root value={0} style={{ width: '100px' }}>
					<Meter.Track>
						<Meter.Indicator data-testid="indicator" />
					</Meter.Track>
				</Meter.Root>
			`);

			const indicator = screen.getByTestId('indicator');

			expectComputedStyle(indicator, {
				insetInlineStart: '0px',
				width: '0px',
			});
		});
	});
});
