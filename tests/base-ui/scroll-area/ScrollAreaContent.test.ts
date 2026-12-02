// Ported from mui/base-ui packages/react/src/scroll-area/content/ScrollAreaContent.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { ScrollArea } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

describe('<ScrollArea.Content />', () => {
	const { render } = createRenderer();

	describeConformance(ScrollArea.Content, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<ScrollArea.Root>
				<ScrollArea.Viewport><Part {...partProps} bind:ref /></ScrollArea.Viewport>
			</ScrollArea.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <ScrollArea.Viewport>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<ScrollArea.Root>
						<ScrollArea.Content />
					</ScrollArea.Root>
				`),
			).rejects.toThrow(
				'Base UI: ScrollAreaViewportContext missing. ScrollAreaViewport parts must be placed within <ScrollArea.Viewport>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it.skipIf(isJSDOM)('recomputes overflow when observed content resizes', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { contentHeight } = $props();</script>
				<ScrollArea.Root data-testid="root" style={{ width: 100, height: 100 }}>
					<ScrollArea.Viewport style={{ width: '100%', height: '100%' }}>
						<ScrollArea.Content data-testid="content" style={{ height: contentHeight }} />
					</ScrollArea.Viewport>
				</ScrollArea.Root>
			`,
			{ props: { contentHeight: 50 } },
		);
		const root = screen.getByTestId('root');

		await waitFor(() => expect(root).not.toHaveAttribute('data-has-overflow-y'));

		await setProps({ contentHeight: 1000 });

		await waitFor(() => expect(root).toHaveAttribute('data-has-overflow-y'));
	});

	it('supports a custom content renderer that does not forward its ref', async () => {
		// Svelte: the ref arrives as an attachment in the snippet's props; `Object.entries` leaves out
		// symbol keys, so the element spreads everything but the ref.
		await render(svelte`
			<ScrollArea.Root>
				<ScrollArea.Viewport>
					<ScrollArea.Content data-testid="content">
						{#snippet render({ children, ...props })}
							<div {...Object.fromEntries(Object.entries(props))}>{@render children?.()}</div>
						{/snippet}
					</ScrollArea.Content>
				</ScrollArea.Viewport>
			</ScrollArea.Root>
		`);

		expect(screen.getByTestId('content')).toBeInTheDocument();
	});
});
