// Ported from mui/base-ui packages/react/src/autocomplete/value/AutocompleteValue.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { screen } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';

describe('<Autocomplete.Value />', () => {
	const { render } = createRenderer();

	describe('prop: children', () => {
		it('renders current input value via function child', async () => {
			await render(
				svelte`
        	<Autocomplete.Root defaultValue="hel">
        		<Autocomplete.Trigger>
        			<Autocomplete.Value>
        				{#snippet children(val)}
        					<div data-testid="value">
        						{val}
        					</div>
        				{/snippet}
        			</Autocomplete.Value>
        		</Autocomplete.Trigger>
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						<Autocomplete.Item value="hello">hello</Autocomplete.Item>
        						<Autocomplete.Item value="help">help</Autocomplete.Item>
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('hel');
		});

		it('renders function child with empty string when no value typed', async () => {
			await render(
				svelte`
        	<Autocomplete.Root>
        		<Autocomplete.Value>
        			{#snippet children(val)}
        				<div data-testid="value">
        					{#if val === ''}
        						empty
        					{:else}
        						{String(val)}
        					{/if}
        				</div>
        			{/snippet}
        		</Autocomplete.Value>
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						<Autocomplete.Item value="a">a</Autocomplete.Item>
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('empty');
		});

		it('overrides the display when children is a static ReactNode', async () => {
			await render(
				svelte`
        	<Autocomplete.Root defaultValue="test-value">
        		<Autocomplete.Value>Custom Display Text</Autocomplete.Value>
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						<Autocomplete.Item value="test-value">Test</Autocomplete.Item>
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
			);

			expect(screen.getByText('Custom Display Text')).not.toBe(null);
		});

		it('renders complex ReactNode children', async () => {
			await render(
				svelte`
        	<Autocomplete.Root defaultValue="test">
        		<Autocomplete.Value>
        			<span data-testid="complex">
        				<strong>Bold</strong>
        				and
        				<em>italic</em>
        				text
        			</span>
        		</Autocomplete.Value>
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						<Autocomplete.Item value="test">Test</Autocomplete.Item>
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
			);

			const element = screen.getByTestId('complex');
			expect(element.querySelector('strong')).toHaveTextContent('Bold');
			expect(element.querySelector('em')).toHaveTextContent('italic');
		});
	});
});
