// Ported from mui/base-ui packages/react/src/accordion/item/AccordionItem.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Accordion } from '../../../src/index.js';
import type { AccordionItemState } from '../../../src/index.js';
import { createRenderer, describeConformance, isJSDOM, screen, svelte } from '../../utils/index.js';

describe('<Accordion.Item />', () => {
	const { render } = createRenderer();

	it('throws when rendered outside an Accordion.Root', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Accordion.Item />`)).rejects.toThrow(
				'Base UI: AccordionRootContext is missing. Accordion parts must be placed within <Accordion.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describeConformance(Accordion.Item, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Accordion.Root><Part {...partProps} bind:ref /></Accordion.Root>
		`,
	}));

	describe('state', () => {
		it.skipIf(isJSDOM)(
			'does not report hidden=true after the item has started opening',
			async () => {
				const renderSpy = vi.fn<(state: AccordionItemState) => string>(() => '');
				const { user } = await render(
					svelte`
					<script lang="ts">let { renderSpy } = $props();</script>
					<Accordion.Root>
						<Accordion.Item>
							{#snippet render({ children, ...props }, state)}
								{renderSpy(state)}
								<div {...props}>{@render children?.()}</div>
							{/snippet}
							<Accordion.Header>
								<Accordion.Trigger>Trigger</Accordion.Trigger>
							</Accordion.Header>
							<Accordion.Panel>Panel</Accordion.Panel>
						</Accordion.Item>
					</Accordion.Root>
				`,
					{ props: { renderSpy } },
				);

				await user.click(screen.getByRole('button', { name: 'Trigger' }));

				expect(
					renderSpy.mock.calls.some(([state]) => state.open === true && state.hidden === true),
				).toBe(false);
			},
		);
	});
});
