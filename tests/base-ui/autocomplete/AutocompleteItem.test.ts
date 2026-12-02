// Ported from mui/base-ui packages/react/src/autocomplete/item/AutocompleteItem.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { screen, waitFor } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';

describe('<Autocomplete.Item />', () => {
	const { render } = createRenderer();

	describe('prop: onClick', () => {
		it('calls onClick when clicked with a pointer', async () => {
			const handleClick = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleClick } = $props(); </script>
        	<Autocomplete.Root items={['apple', 'banana']} openOnInputClick>
        		<Autocomplete.Input data-testid="input" />
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						{#snippet item(item: string)}
        							<Autocomplete.Item value={item} onclick={handleClick}>
        								{item}
        							</Autocomplete.Item>
        						{/snippet}
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
				{ props: { handleClick } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);

			const option = screen.getByRole('option', { name: 'banana' });
			await user.click(option);

			expect(handleClick.mock.calls.length).toBe(1);
		});

		it('calls onClick when selected with Enter key (via root interaction)', async () => {
			const handleClick = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleClick } = $props(); </script>
        	<Autocomplete.Root items={['one', 'two']} openOnInputClick>
        		<Autocomplete.Input data-testid="input" />
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						{#snippet item(item: string)}
        							<Autocomplete.Item value={item} onclick={handleClick}>
        								{item}
        							</Autocomplete.Item>
        						{/snippet}
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
				{ props: { handleClick } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			// Move highlight to an option then press Enter to select it
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			expect(handleClick.mock.calls.length).toBe(1);
		});
	});

	it('does not expose data-selected when reopening after a value is chosen', async () => {
		const { user } = await render(
			svelte`
      	<Autocomplete.Root openOnInputClick>
      		<Autocomplete.Input data-testid="input" />
      		<Autocomplete.Portal>
      			<Autocomplete.Positioner>
      				<Autocomplete.Popup>
      					<Autocomplete.List>
      						<Autocomplete.Item value="apple">apple</Autocomplete.Item>
      						<Autocomplete.Item value="banana">banana</Autocomplete.Item>
      					</Autocomplete.List>
      				</Autocomplete.Popup>
      			</Autocomplete.Positioner>
      		</Autocomplete.Portal>
      	</Autocomplete.Root>
      `,
		);

		const input = screen.getByTestId('input');

		await user.click(input);
		await user.click(screen.getByRole('option', { name: 'banana' }));
		await user.click(input);

		await waitFor(() =>
			expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute('data-selected'),
		);
	});
});
