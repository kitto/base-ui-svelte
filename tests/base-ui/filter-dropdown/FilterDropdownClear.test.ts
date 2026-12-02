// Ported from mui/base-ui packages/react/src/filter-dropdown/clear/FilterDropdownClear.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { screen } from '../../utils/index.js';
import {
	createRenderer,
	describeConformance,
	resetBrowserPointer,
	svelte,
} from '../../utils/index.js';
import * as FilterDropdown from './fixtures/index.js';

describe('<FilterDropdown.Clear />', () => {
	beforeEach(resetBrowserPointer);

	const { render } = createRenderer();

	describeConformance(FilterDropdown.Clear, () => ({
		refInstanceof: window.HTMLButtonElement,
		button: true,
		render,
		wrapper: svelte`
    	<script lang="ts"> let { Part, partProps, ref = $bindable() } = $props(); import ControlledFilterDropdownRoot from './fixtures/ControlledFilterDropdownRoot.svelte'; import * as FilterDropdown from './fixtures/index.js'; </script>
    	<ControlledFilterDropdownRoot initialValue="can">
    		<FilterDropdown.Popup id={undefined}>
    			<FilterDropdown.Input aria-label="Filter" />
    			<Part {...partProps} bind:ref />
    		</FilterDropdown.Popup>
    	</ControlledFilterDropdownRoot>
    `,
	}));

	it('does not render when the filter value is empty', async () => {
		await render(
			svelte`
      	<script lang="ts"> import ControlledFilterDropdownRoot from './fixtures/ControlledFilterDropdownRoot.svelte'; import * as FilterDropdown from './fixtures/index.js'; </script>
      	<ControlledFilterDropdownRoot>
      		<FilterDropdown.Popup id={undefined}>
      			<FilterDropdown.Input aria-label="Filter" />
      			<FilterDropdown.Clear data-testid="clear" />
      		</FilterDropdown.Popup>
      	</ControlledFilterDropdownRoot>
      `,
		);

		expect(screen.queryByTestId('clear')).toBe(null);
	});

	it('clears the filter value and focuses the input when clicked', async () => {
		const onValueChange = vi.fn();
		const { user } = await render(
			svelte`
      	<script lang="ts"> import ControlledFilterDropdownRoot from './fixtures/ControlledFilterDropdownRoot.svelte'; import * as FilterDropdown from './fixtures/index.js'; let { onValueChange } = $props(); </script>
      	<ControlledFilterDropdownRoot initialValue="can" onValueChange={onValueChange}>
      		<FilterDropdown.Popup id={undefined}>
      			<FilterDropdown.Input aria-label="Filter countries" />
      			<FilterDropdown.Clear aria-label="Clear filter" />
      		</FilterDropdown.Popup>
      	</ControlledFilterDropdownRoot>
      `,
			{ props: { onValueChange } },
		);

		const input = screen.getByRole('searchbox', { name: 'Filter countries' });
		await user.click(screen.getByLabelText('Clear filter'));

		expect(input).toHaveValue('');
		expect(input).toHaveFocus();
		expect(screen.queryByLabelText('Clear filter')).toBe(null);
		expect(onValueChange).toHaveBeenLastCalledWith(
			'',
			expect.objectContaining({ reason: 'clear-press' }),
		);
	});

	it('does nothing when disabled', async () => {
		const { user } = await render(
			svelte`
      	<script lang="ts"> import ControlledFilterDropdownRoot from './fixtures/ControlledFilterDropdownRoot.svelte'; import * as FilterDropdown from './fixtures/index.js'; </script>
      	<ControlledFilterDropdownRoot initialValue="can">
      		<FilterDropdown.Popup id={undefined}>
      			<FilterDropdown.Input aria-label="Filter countries" />
      			<FilterDropdown.Clear aria-label="Clear filter" disabled />
      		</FilterDropdown.Popup>
      	</ControlledFilterDropdownRoot>
      `,
		);

		const clear = screen.getByLabelText('Clear filter');
		expect(clear).toBeDisabled();

		await user.click(clear);

		expect(screen.getByRole('searchbox', { name: 'Filter countries' })).toHaveValue('can');
	});

	it('ignores a click on a disabled non-native button', async () => {
		const onValueChange = vi.fn();

		const { user } = await render(
			svelte`
      	<script lang="ts"> import ControlledFilterDropdownRoot from './fixtures/ControlledFilterDropdownRoot.svelte'; import * as FilterDropdown from './fixtures/index.js'; let { onValueChange } = $props(); </script>
      	<ControlledFilterDropdownRoot initialValue="can" onValueChange={onValueChange}>
      		<FilterDropdown.Popup id={undefined}>
      			<FilterDropdown.Input aria-label="Filter countries" />
      			<FilterDropdown.Clear aria-label="Clear filter" disabled nativeButton={false}>
      				{#snippet render({ children, ...props })}
      					<div {...props}>
      						{@render children?.()}
      					</div>
      				{/snippet}
      			</FilterDropdown.Clear>
      		</FilterDropdown.Popup>
      	</ControlledFilterDropdownRoot>
      `,
			{ props: { onValueChange } },
		);

		await user.click(screen.getByLabelText('Clear filter'));

		expect(onValueChange).not.toHaveBeenCalled();
	});
});
