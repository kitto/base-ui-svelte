// Ported from mui/base-ui packages/react/src/combobox/list/ComboboxList.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { act, createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Combobox.List />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.List, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root><Part {...partProps} bind:ref /></Combobox.Root>
		`,
	}));

	it('sets role=listbox and aria-multiselectable in multiple mode', async () => {
		await render(svelte`
			<Combobox.Root multiple defaultOpen>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const list = screen.getByRole('listbox');
		expect(list).toHaveAttribute('aria-multiselectable', 'true');
	});

	it('sets aria-readonly on the listbox when the root is readOnly', async () => {
		await render(svelte`
			<Combobox.Root readOnly defaultOpen>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.getByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
	});

	it('does not set aria-readonly on the grid when the root is readOnly', async () => {
		await render(svelte`
			<Combobox.Root readOnly defaultOpen grid>
				<Combobox.Input data-testid="input" /><Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Row><Combobox.Item value="a">a</Combobox.Item></Combobox.Row>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		// `aria-readonly` on a grid describes cell editability, so the combobox carries the state.
		expect(screen.getByRole('grid')).not.toHaveAttribute('aria-readonly');
		expect(screen.getByTestId('input')).toHaveAttribute('aria-readonly', 'true');
	});

	it('does not set aria-readonly on the listbox by default', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-readonly');
	});

	// PENDING(autocomplete): Autocomplete is ported later in this batch.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('sets aria-readonly on the Autocomplete listbox when the root is readOnly', async () => {
		await render(svelte`
			<Autocomplete.Root readOnly defaultOpen>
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
		`);

		expect(screen.getByRole('listbox')).toHaveAttribute('aria-readonly', 'true');
	});

	it('does not prevent Enter when no item is highlighted', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen>
				<Combobox.Input /><Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const list = screen.getByRole('listbox');
		const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
		await act(async () => list.dispatchEvent(event));
		expect(event.defaultPrevented).toBe(false);
	});

	it('selects the highlighted item with Enter', async () => {
		const onValueChange = vi.fn();
		const { user } = await render(
			svelte`
				<script lang="ts">let { onValueChange } = $props();</script>
			<Combobox.Root defaultOpen {onValueChange}>
				<Combobox.Input /><Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
			`,
			{ props: { onValueChange } },
		);

		await user.click(screen.getByRole('combobox'));
		await user.keyboard('{ArrowDown}');

		const list = screen.getByRole('listbox');
		const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
		await act(async () => list.dispatchEvent(event));

		expect(onValueChange).toHaveBeenCalledWith('a', expect.anything());
	});

	it.each([{ disabled: true }, { readOnly: true }])(
		'ignores Enter when interaction is disabled: %o',
		async (rootProps) => {
			const onValueChange = vi.fn();
			await render(
				svelte`
					<script lang="ts">let { onValueChange, rootProps } = $props();</script>
			<Combobox.Root defaultOpen {onValueChange} {...rootProps}>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
				`,
				{ props: { onValueChange, rootProps } },
			);

			const list = screen.getByRole('listbox');
			const event = new KeyboardEvent('keydown', {
				key: 'Enter',
				bubbles: true,
				cancelable: true,
			});
			await act(async () => list.dispatchEvent(event));

			expect(onValueChange).not.toHaveBeenCalled();
		},
	);
});
