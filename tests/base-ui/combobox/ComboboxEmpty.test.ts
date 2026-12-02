// Ported from mui/base-ui packages/react/src/combobox/empty/ComboboxEmpty.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, svelte } from '../../utils/index.js';
import { screen } from '../../utils/index.js';
import { INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY } from '../../../src/base/react/internals/useInitialLiveRegionTextMutation.svelte.js';

describe('<Combobox.Empty />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Empty, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Combobox.Root defaultOpen>
    		<Combobox.Portal>
    			<Combobox.Positioner>
    				<Combobox.Popup>
    					<Part {...partProps} bind:ref />
    					<Combobox.List />
    				</Combobox.Popup>
    			</Combobox.Positioner>
    		</Combobox.Portal>
    	</Combobox.Root>
    `,
	}));

	it('renders when there are no filtered items', async () => {
		await render(
			svelte`
      	<Combobox.Root items={[]} defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Empty data-testid="empty">No results</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		expect(screen.getByTestId('empty')).toHaveTextContent('No results');
		expect(screen.getByTestId('empty')).toHaveAttribute('role', 'status');
	});

	it('does not render when there are items', async () => {
		await render(
			svelte`
      	<Combobox.Root items={['a']} defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Empty>No results</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		expect(screen.queryByText(/No results/)).toBe(null);
	});

	it('renders when the search query matches no items', async () => {
		await render(
			svelte`
      	<Combobox.Root items={['a', 'b', 'c']} defaultInputValue="d" defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Empty data-testid="empty">No results</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		expect(screen.getByTestId('empty')).toHaveTextContent('No results');
	});

	it('does not render when the search query matches an item', async () => {
		await render(
			svelte`
      	<Combobox.Root items={['a', 'b', 'c']} defaultInputValue="c" defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Empty data-testid="empty">No results</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		expect(screen.queryByText(/No results/)).toBe(null);
	});

	describe('a11y', () => {
		const { render: renderFakeTimers, clock } = createRenderer();

		clock.withFakeTimers();

		it('removes the initial text mutation after the reset delay', async () => {
			await renderFakeTimers(
				svelte`
        	<Combobox.Root items={[]} defaultOpen>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Empty data-testid="empty">No results</Combobox.Empty>
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			expect(screen.getByRole('status')).toBe(screen.getByTestId('empty'));
			expect(screen.getByTestId('empty').textContent).toBe('No results\u2060');

			await clock.tick(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(screen.getByTestId('empty').textContent).toBe('No results');
		});

		it('updates the live region immediately when the empty content appears after mount', async () => {
			const { setProps } = await renderFakeTimers(
				svelte`
        	<script lang="ts">let { items } = $props();</script>
        	<Combobox.Root {items} defaultOpen>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Empty data-testid="empty">No results</Combobox.Empty>
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items: ['a'] } },
			);

			expect(screen.getByTestId('empty')).toHaveTextContent('');
			expect(screen.getByRole('status')).toBe(screen.getByTestId('empty'));

			await setProps({ items: [] });

			expect(screen.getByTestId('empty')).toHaveTextContent('No results');
		});

		it('preserves a custom render prop on the visible element', async () => {
			await renderFakeTimers(
				svelte`
        	<Combobox.Root items={[]} defaultOpen>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Empty>
        						{#snippet render({ children, ...props })}
        							<p {...props} data-testid="custom-empty">
        								{@render children?.()}
        							</p>
        						{/snippet}
                  No results
        					</Combobox.Empty>
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			expect(screen.getByTestId('custom-empty').tagName).toBe('P');
			expect(screen.getByRole('status')).toBe(screen.getByTestId('custom-empty'));
			expect(screen.getByTestId('custom-empty').textContent).toBe('No results\u2060');

			await clock.tick(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(screen.getByTestId('custom-empty').textContent).toBe('No results');
		});
	});
});
