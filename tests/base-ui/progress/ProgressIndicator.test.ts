// Ported from mui/base-ui packages/react/src/progress/indicator/ProgressIndicator.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Progress } from '../../../src/index.js';
import { createRenderer, describeConformance, isJSDOM, screen, svelte } from '../../utils/index.js';

// As `toHaveComputedStyle` in @mui/internal-test-utils.
function expectComputedStyle(element: HTMLElement, expected: Record<string, string>) {
	const computed = getComputedStyle(element) as unknown as Record<string, string>;
	for (const [key, value] of Object.entries(expected)) {
		expect(computed[key]).toBe(value);
	}
}

describe('<Progress.Indicator />', () => {
	const { render } = createRenderer();

	describeConformance(Progress.Indicator, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Progress.Root value={40}><Part {...partProps} bind:ref /></Progress.Root>
		`,
	}));

	describe.skipIf(isJSDOM)('internal styles', () => {
		it('determinate', async () => {
			await render(svelte`
				<Progress.Root value={33}>
					<Progress.Track>
						<Progress.Indicator data-testid="indicator">
							{#snippet render({ children, ...props })}<span {...props}>{@render children?.()}</span>{/snippet}
						</Progress.Indicator>
					</Progress.Track>
				</Progress.Root>
			`);

			const indicator = screen.getByTestId('indicator');

			expectComputedStyle(indicator, {
				insetInlineStart: '0px',
				width: '33%',
			});
		});

		it('sets zero width when value is 0', async () => {
			await render(svelte`
				<Progress.Root value={0}>
					<Progress.Track>
						<Progress.Indicator data-testid="indicator" />
					</Progress.Track>
				</Progress.Root>
			`);

			const indicator = screen.getByTestId('indicator');

			expectComputedStyle(indicator, {
				insetInlineStart: '0px',
				width: '0px',
			});
		});

		// oxlint-disable-next-line vitest/expect-expect -- asserts in expectComputedStyle, as upstream
		it('indeterminate', async () => {
			await render(svelte`
				<Progress.Root value={null}>
					<Progress.Track>
						<Progress.Indicator data-testid="indicator" />
					</Progress.Track>
				</Progress.Root>
			`);

			const indicator = screen.getByTestId('indicator');

			expectComputedStyle(indicator, {});
		});
	});
});
