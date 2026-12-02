// Ported from mui/base-ui packages/react/src/select/value/SelectValue.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	screen,
	fireEvent,
	flushMicrotasks,
	svelte,
} from '../../utils/index.js';

describe('<Select.Value />', () => {
	const { render } = createRenderer();

	describeConformance(Select.Value, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open><Part {...partProps} bind:ref /></Select.Root>
		`,
	}));

	describe('prop: children', () => {
		it('accepts a function with a value parameter', async () => {
			const children = vi.fn();
			await render(
				svelte`
						<script lang="ts">let { children: childrenSpy } = $props();</script>
						<Select.Root value="1">
							<Select.Trigger>
								<Select.Value>
									{#snippet children(value)}{(childrenSpy(value), value)}{/snippet}
								</Select.Value>
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value="1">one</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { children } },
			);

			fireEvent.click(screen.getByText('1'));
			await flushMicrotasks();

			expect(children.mock.calls[0]?.[0]).toBe('1');
			expect(children.mock.calls[0]?.at(-1)).toBe('1');
		});

		it('overrides the text when children is a string', async () => {
			await render(
				svelte`
						<Select.Root value="1">
							<Select.Value>one</Select.Value>
						</Select.Root>
				`,
			);

			expect(screen.getByText('one')).not.toBe(null);
		});
	});

	describe('prop: items (object format)', () => {
		it('displays the label from items object when no children are provided', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
				mono: 'Monospace',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="sans" {items}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value="sans">Sans-serif</Select.Item>
										<Select.Item value="serif">Serif</Select.Item>
										<Select.Item value="mono">Monospace</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');
		});

		it('updates the label when value changes with items object', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
				mono: 'Monospace',
			};

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { items } = $props();
						let value = $state<string | null>('sans');
						function setValue(next: any) {
						value = typeof next === 'function' ? next(value) : next;
					}
					</script>
					<div>
						<button onclick={() => setValue('serif')}>serif</button>
						<button onclick={() => setValue('mono')}>mono</button>
						<Select.Root value={value} onValueChange={setValue} items={items}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value="sans">Sans-serif</Select.Item>
										<Select.Item value="serif">Serif</Select.Item>
										<Select.Item value="mono">Monospace</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
					</div>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');

			await user.click(screen.getByRole('button', { name: 'serif' }));
			expect(screen.getByTestId('value')).toHaveTextContent('Serif');

			await user.click(screen.getByRole('button', { name: 'mono' }));
			expect(screen.getByTestId('value')).toHaveTextContent('Monospace');
		});

		it('falls back to raw value when value is not in items object', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="unknown" {items}>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('unknown');
		});

		it('supports ReactNode labels in items object', async () => {
			const items = {
				sans: createRawSnippet(() => ({ render: () => '<span>Sans-serif</span>' })),
				serif: createRawSnippet(() => ({ render: () => '<span>Serif</span>' })),
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="sans" {items}>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value').querySelector('span')).toHaveTextContent('Sans-serif');
		});

		it('can lookup null value', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
				null: 'Null',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value={null} {items}>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Null');
		});
	});

	describe('prop: items (array format)', () => {
		it('displays the label from items array when no children are provided', async () => {
			const items = [
				{ value: 'sans', label: 'Sans-serif' },
				{ value: 'serif', label: 'Serif' },
				{ value: 'mono', label: 'Monospace' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="serif" {items}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value="sans">Sans-serif</Select.Item>
										<Select.Item value="serif">Serif</Select.Item>
										<Select.Item value="mono">Monospace</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Serif');
		});

		it('updates the label when value changes with items array', async () => {
			const items = [
				{ value: 'sans', label: 'Sans-serif' },
				{ value: 'serif', label: 'Serif' },
				{ value: 'mono', label: 'Monospace' },
			];

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { items } = $props();
						let value = $state<string | null>('sans');
						function setValue(next: any) {
						value = typeof next === 'function' ? next(value) : next;
					}
					</script>
					<div>
						<button onclick={() => setValue('serif')}>serif</button>
						<button onclick={() => setValue('mono')}>mono</button>
						<Select.Root value={value} onValueChange={setValue} items={items}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value="sans">Sans-serif</Select.Item>
										<Select.Item value="serif">Serif</Select.Item>
										<Select.Item value="mono">Monospace</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
					</div>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif');

			await user.click(screen.getByRole('button', { name: 'serif' }));
			expect(screen.getByTestId('value')).toHaveTextContent('Serif');

			await user.click(screen.getByRole('button', { name: 'mono' }));
			expect(screen.getByTestId('value')).toHaveTextContent('Monospace');
		});

		it('falls back to raw value when value is not in items array', async () => {
			const items = [
				{ value: 'sans', label: 'Sans-serif' },
				{ value: 'serif', label: 'Serif' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="unknown" {items}>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('unknown');
		});

		it('supports ReactNode labels in items array', async () => {
			const items = [
				{
					value: 'bold',
					label: createRawSnippet(() => ({ render: () => '<strong>Bold Text</strong>' })),
				},
				{
					value: 'italic',
					label: createRawSnippet(() => ({ render: () => '<em>Italic Text</em>' })),
				},
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="bold" {items}>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value').querySelector('strong')).toHaveTextContent('Bold Text');
		});

		it('is not stale after being updated', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let value = $state<string | null>('a');
						function setValue(next: any) {
						value = typeof next === 'function' ? next(value) : next;
					}
						let items = $state([
							{ value: 'a', label: 'a' },
							{ value: 'b', label: 'b' },
						]);
						function updateItems() {
							items = [
								{ value: 'a', label: 'a new' },
								{ value: 'b', label: 'b new' },
								{ value: 'c', label: 'c' },
							];
						}
					</script>
					<div>
						<button onclick={updateItems}>update</button>
						<button onclick={() => setValue('c')}>select c</button>
						<Select.Root value={value} onValueChange={setValue} items={items}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										{#each items as item (item.value)}
											<Select.Item value={item.value}>
												{item.label}
											</Select.Item>
										{/each}
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
					</div>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('a');

			await user.click(screen.getByRole('button', { name: 'update' }));

			expect(screen.getByTestId('value')).toHaveTextContent('a new');

			await user.click(screen.getByRole('button', { name: 'select c' }));

			expect(screen.getByTestId('value')).toHaveTextContent('c');
		});
	});

	describe('prop: itemToStringLabel', () => {
		it('uses custom itemToStringLabel function', async () => {
			const items = [
				{ country: 'United States', code: 'US' },
				{ country: 'Canada', code: 'CA' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value={items[1]} itemToStringLabel={(i: any) => i.country} itemToStringValue={(i: any) => i.code}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										{#each items as it (it.code)}
											<Select.Item value={it}>
												{it.country}
											</Select.Item>
										{/each}
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Canada');
		});

		it('falls back to label/value properties when functions are not provided', async () => {
			const items = [
				{ label: 'United States', value: 'US' },
				{ label: 'Canada', value: 'CA' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root name="country" value={items[1]}>
							<Select.Trigger>
								<Select.Value data-testid="value" />
							</Select.Trigger>
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										{#each items as it (it.value)}
											<Select.Item value={it}>
												{it.label}
											</Select.Item>
										{/each}
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Canada');

			const hiddenInput = screen.getByRole('textbox', {
				hidden: true,
			});
			expect(hiddenInput).toHaveValue('CA');
		});
	});

	describe('prop: children (takes precedence over items)', () => {
		it('uses children string over items object', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="sans" {items}>
							<Select.Value data-testid="value">Custom Text</Select.Value>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Custom Text');
		});

		it('uses children function over items array', async () => {
			const items = [
				{ value: 'sans', label: 'Sans-serif' },
				{ value: 'serif', label: 'Serif' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value="sans" {items}>
							<Select.Value data-testid="value">{#snippet children(value)}Custom: {value}{/snippet}</Select.Value>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Custom: sans');
		});
	});

	it('changes text when the value changes', async () => {
		const { user } = await render(
			svelte`
				<script lang="ts">
					let value = $state<string | null>(null);
					function setValue(next: any) {
						value = typeof next === 'function' ? next(value) : next;
					}
				</script>
				<div>
					<button onclick={() => setValue('1')}>1</button>
					<button onclick={() => setValue('2')}>2</button>
					<button onclick={() => setValue(null)}>null</button>
					<Select.Root value={value} onValueChange={setValue}>
						<Select.Trigger>
							<Select.Value data-testid="value">{#snippet children(val)}{val ?? 'initial'}{/snippet}</Select.Value>
						</Select.Trigger>
						<Select.Portal>
							<Select.Positioner>
								<Select.Popup>
									<Select.Item value="1">1</Select.Item>
									<Select.Item value="2">2</Select.Item>
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
				</div>
			`,
		);

		await user.click(screen.getByText('initial'));
		await flushMicrotasks();

		await user.click(screen.getByRole('button', { name: '1' }));
		expect(screen.getByTestId('value')).toHaveTextContent('1');

		await user.click(screen.getByRole('button', { name: '2' }));
		expect(screen.getByTestId('value')).toHaveTextContent('2');

		await user.click(screen.getByRole('button', { name: 'null' }));
		expect(screen.getByTestId('value')).toHaveTextContent('initial');
	});

	describe('prop: multiple', () => {
		it('displays comma-separated labels for multiple values with items object', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
				mono: 'Monospace',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value={['sans', 'serif']} {items} multiple>
							<Select.Trigger>
								<span data-testid="value">
									<Select.Value />
								</span>
							</Select.Trigger>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Sans-serif, Serif');
		});

		it('displays comma-separated labels for multiple values with items array', async () => {
			const items = [
				{ value: 'serif', label: 'Serif' },
				{ value: 'mono', label: 'Monospace' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value={['serif', 'mono']} {items} multiple>
							<Select.Trigger>
								<span data-testid="value">
									<Select.Value />
								</span>
							</Select.Trigger>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Serif, Monospace');
		});

		it('supports ReactNode labels for multiple selections', async () => {
			const items = [
				{
					value: 'bold',
					label: createRawSnippet(() => ({ render: () => '<strong>Bold Text</strong>' })),
				},
				{
					value: 'italic',
					label: createRawSnippet(() => ({ render: () => '<em>Italic Text</em>' })),
				},
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value={['bold', 'italic']} {items} multiple>
							<Select.Trigger>
								<span data-testid="value">
									<Select.Value />
								</span>
							</Select.Trigger>
						</Select.Root>
				`,
				{ props: { items } },
			);

			const value = screen.getByTestId('value');
			expect(value.querySelector('strong')).toHaveTextContent('Bold Text');
			expect(value.querySelector('em')).toHaveTextContent('Italic Text');
			expect(value).toHaveTextContent('Bold Text, Italic Text');
		});

		it('falls back to raw values when no items are provided', async () => {
			await render(
				svelte`
						<Select.Root value={['serif', 'mono']} multiple>
							<Select.Trigger>
								<span data-testid="value">
									<Select.Value />
								</span>
							</Select.Trigger>
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('serif, mono');
		});

		it('displays single value when only one value is selected in multiple mode', async () => {
			await render(
				svelte`
						<Select.Root value={['sans']} multiple>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('sans');
		});

		it('displays empty when no values are selected in multiple mode', async () => {
			await render(
				svelte`
						<Select.Root value={[]} multiple>
							<Select.Value data-testid="value" />
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('');
		});

		it('children function receives array of values in multiple mode', async () => {
			const children = vi.fn();
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
			};

			await render(
				svelte`
						<script lang="ts">let { items, children: childrenSpy } = $props();</script>
						<Select.Root value={['sans', 'serif']} {items} multiple>
							<Select.Value>
								{#snippet children(values)}{(childrenSpy(values), 'Selected: ' + (Array.isArray(values) ? values.join(' + ') : values))}{/snippet}
							</Select.Value>
						</Select.Root>
				`,
				{ props: { items, children } },
			);

			expect(children.mock.calls[0]?.[0]).toEqual(['sans', 'serif']);
			expect(screen.getByText('Selected: sans + serif')).not.toBe(null);
		});

		it('children prop takes precedence over items in multiple mode', async () => {
			const items = {
				sans: 'Sans-serif',
				serif: 'Serif',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root value={['sans', 'serif']} {items} multiple>
							<Select.Value data-testid="value">Custom Multiple Text</Select.Value>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Custom Multiple Text');
		});

		it('defaults to empty array when no value is provided', async () => {
			const renderValue = vi.fn();

			await render(
				svelte`
						<script lang="ts">let { renderValue } = $props();</script>
						<Select.Root multiple>
							<Select.Value>{#snippet children(value)}{renderValue(value)}{/snippet}</Select.Value>
						</Select.Root>
				`,
				{ props: { renderValue } },
			);

			expect(renderValue.mock.calls[0]?.[0]).toEqual([]);
		});
	});

	describe('prop: placeholder', () => {
		it('displays placeholder when no value is selected', async () => {
			await render(
				svelte`
						<Select.Root>
							<Select.Value data-testid="value" placeholder="Select an option" />
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
		});

		it('displays placeholder when value is null', async () => {
			await render(
				svelte`
						<Select.Root value={null}>
							<Select.Value data-testid="value" placeholder="Select an option" />
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
		});

		it('does not display placeholder when value is selected', async () => {
			await render(
				svelte`
						<Select.Root value="option1">
							<Select.Value data-testid="value" placeholder="Select an option" />
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value="option1">Option 1</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('option1');
		});

		it('children prop takes precedence over placeholder', async () => {
			await render(
				svelte`
						<Select.Root>
							<Select.Value data-testid="value" placeholder="Select an option">
								Custom Text
							</Select.Value>
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Custom Text');
		});

		it('children function takes precedence over placeholder', async () => {
			await render(
				svelte`
						<Select.Root>
							<Select.Value data-testid="value" placeholder="Select an option">
								{(value) => value || 'Function fallback'}
							</Select.Value>
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Function fallback');
		});

		it('null item label in items takes precedence over placeholder', async () => {
			const items = [
				{ value: null, label: 'None' },
				{ value: 'option1', label: 'Option 1' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root {items}>
							<Select.Value data-testid="value" placeholder="Select an option" />
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value={null}>None</Select.Item>
										<Select.Item value="option1">Option 1</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('None');
		});

		it('uses placeholder when items have null value without label', async () => {
			const items = [
				{ value: null, label: null },
				{ value: 'option1', label: 'Option 1' },
			];

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root {items}>
							<Select.Value data-testid="value" placeholder="Select an option" />
							<Select.Portal>
								<Select.Positioner>
									<Select.Popup>
										<Select.Item value={null}>None</Select.Item>
										<Select.Item value="option1">Option 1</Select.Item>
									</Select.Popup>
								</Select.Positioner>
							</Select.Portal>
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
		});

		it('displays placeholder when object items do not have a null key', async () => {
			const items = {
				option1: 'Option 1',
				option2: 'Option 2',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root {items}>
							<Select.Value data-testid="value" placeholder="Select an option" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Select an option');
		});

		it('null key label in object items takes precedence over placeholder', async () => {
			const items = {
				null: 'None',
				option1: 'Option 1',
			};

			await render(
				svelte`
						<script lang="ts">let { items } = $props();</script>
						<Select.Root {items}>
							<Select.Value data-testid="value" placeholder="Select an option" />
						</Select.Root>
				`,
				{ props: { items } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('None');
		});

		it('supports ReactNode as placeholder', async () => {
			await render(
				svelte`
						<Select.Root>
							<Select.Value data-testid="value">
								{#snippet placeholder()}<span data-testid="placeholder">Select an option</span>{/snippet}
							</Select.Value>
						</Select.Root>
				`,
			);

			expect(screen.getByTestId('placeholder')).toHaveTextContent('Select an option');
		});
	});
});
