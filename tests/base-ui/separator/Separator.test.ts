// Ported from mui/base-ui packages/react/src/separator/Separator.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Separator } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Separator />', () => {
	const { render } = createRenderer();

	describeConformance(Separator, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
	}));

	it('renders a div with the `separator` role', async () => {
		await render(Separator);
		expect(screen.getByRole('separator')).toBeVisible();
	});

	describe('prop: orientation', () => {
		it.each([{ orientation: 'horizontal' }, { orientation: 'vertical' }] as const)(
			'sets aria-orientation="$orientation"',
			async ({ orientation }) => {
				await render(
					svelte`
						<script lang="ts">let { orientation } = $props();</script>
						<Separator {orientation} />
					`,
					{ props: { orientation } },
				);

				expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', orientation);
			},
		);
	});
});
