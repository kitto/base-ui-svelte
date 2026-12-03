// Ported from mui/base-ui packages/react/src/scroll-area/corner/ScrollAreaCorner.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { ScrollArea } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

function mockViewportMetrics(viewport: HTMLElement | null) {
	if (!viewport) {
		return;
	}

	const metrics = {
		clientHeight: 100,
		scrollHeight: 1000,
		clientWidth: 100,
		scrollWidth: 1000,
	};

	for (const [key, value] of Object.entries(metrics)) {
		const descriptor = Object.getOwnPropertyDescriptor(viewport, key);
		if (!descriptor || descriptor.configurable) {
			Object.defineProperty(viewport, key, { value, configurable: true });
		}
	}
}

describe('<ScrollArea.Corner />', () => {
	const { render } = createRenderer();

	describeConformance(ScrollArea.Corner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">
				let { Part, partProps, ref = $bindable() } = $props();
				// \`mockViewportMetrics\` (the wrapper cannot take extra props).
				function mockViewportMetrics(viewport: HTMLElement) {
					for (const key of ['clientHeight', 'clientWidth']) {
						Object.defineProperty(viewport, key, { value: 100, configurable: true });
					}
					for (const key of ['scrollHeight', 'scrollWidth']) {
						Object.defineProperty(viewport, key, { value: 1000, configurable: true });
					}
				}
			</script>
			<ScrollArea.Root>
				<ScrollArea.Viewport {@attach mockViewportMetrics} style={{ width: 100, height: 100 }}>
					<div style="width: 1000px; height: 1000px"></div>
				</ScrollArea.Viewport>
				<ScrollArea.Scrollbar orientation="vertical" keepMounted style={{ width: 10 }}>
					<ScrollArea.Thumb />
				</ScrollArea.Scrollbar>
				<ScrollArea.Scrollbar orientation="horizontal" keepMounted style={{ height: 10 }}>
					<ScrollArea.Thumb />
				</ScrollArea.Scrollbar>
				<Part {...partProps} bind:ref />
			</ScrollArea.Root>
		`,
	}));

	it('is hidden from the accessibility tree by default', async () => {
		await render(
			svelte`
				<script lang="ts">let { mockViewportMetrics } = $props();</script>
				<ScrollArea.Root>
					<ScrollArea.Viewport {@attach mockViewportMetrics} style={{ width: 100, height: 100 }}>
						<div style="width: 1000px; height: 1000px"></div>
					</ScrollArea.Viewport>
					<ScrollArea.Scrollbar orientation="vertical" keepMounted style={{ width: 10 }} />
					<ScrollArea.Scrollbar orientation="horizontal" keepMounted style={{ height: 10 }} />
					<ScrollArea.Corner data-testid="corner" />
				</ScrollArea.Root>
			`,
			{ props: { mockViewportMetrics } },
		);

		expect(screen.getByTestId('corner')).toHaveAttribute('aria-hidden', 'true');
	});

	it('allows overriding aria-hidden', async () => {
		await render(
			svelte`
				<script lang="ts">let { mockViewportMetrics } = $props();</script>
				<ScrollArea.Root>
					<ScrollArea.Viewport {@attach mockViewportMetrics} style={{ width: 100, height: 100 }}>
						<div style="width: 1000px; height: 1000px"></div>
					</ScrollArea.Viewport>
					<ScrollArea.Scrollbar orientation="vertical" keepMounted style={{ width: 10 }} />
					<ScrollArea.Scrollbar orientation="horizontal" keepMounted style={{ height: 10 }} />
					<ScrollArea.Corner data-testid="corner" aria-hidden={undefined} />
				</ScrollArea.Root>
			`,
			{ props: { mockViewportMetrics } },
		);

		expect(screen.getByTestId('corner')).not.toHaveAttribute('aria-hidden');
	});

	describe.skipIf(isJSDOM)('interactions', () => {
		it('should apply correct corner size when both scrollbars are present', async () => {
			await render(svelte`
				<ScrollArea.Root style={{ width: 200, height: 200 }}>
					<ScrollArea.Viewport data-testid="viewport" style={{ width: '100%', height: '100%' }}>
						<div style="width: 1000px; height: 1000px"></div>
					</ScrollArea.Viewport>
					<ScrollArea.Scrollbar orientation="vertical" style={{ width: 10 }} />
					<ScrollArea.Scrollbar orientation="horizontal" style={{ height: 10 }} />
					<ScrollArea.Corner data-testid="corner" />
				</ScrollArea.Root>
			`);

			const corner = screen.getByTestId('corner');

			await waitFor(() => {
				const style = getComputedStyle(corner);
				expect({
					width: style.getPropertyValue('--scroll-area-corner-width'),
					height: style.getPropertyValue('--scroll-area-corner-height'),
				}).toEqual({ width: '10px', height: '10px' });
			});
		});
	});
});
