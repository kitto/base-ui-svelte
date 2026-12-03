// Ported from mui/base-ui packages/react/src/field/item/FieldItem.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Field } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Field.Item />', () => {
	const { render } = createRenderer();

	describeConformance(Field.Item, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Field.Root><Part {...partProps} bind:ref /></Field.Root>
		`,
	}));

	describe('prop: disabled', () => {
		it('reflects disabled state on the item', async () => {
			const renderItem = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { renderItem } = $props();</script>
					<Field.Root>
						<Field.Item disabled data-testid="item">
							{#snippet render(props, state)}
								{renderItem(state)}
								<div {...props}></div>
							{/snippet}
						</Field.Item>
					</Field.Root>
				`,
				{ props: { renderItem } },
			);

			expect(screen.getByTestId('item')).toHaveAttribute('data-disabled');
			expect(renderItem.mock.lastCall?.[0].disabled).toBe(true);
		});

		// PENDING(checkbox): needs Checkbox and CheckboxGroup at 1.9 with Field integration.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('disables a wrapped checkbox', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { onValueChange } = $props();</script>
					<Field.Root name="apple">
						<CheckboxGroup defaultValue={[]} {onValueChange}>
							<Field.Item disabled>
								<Checkbox.Root value="fuji-apple" />
							</Field.Item>
							<Field.Item>
								<Checkbox.Root value="gala-apple" />
							</Field.Item>
						</CheckboxGroup>
					</Field.Root>
				`,
				{ props: { onValueChange } },
			);
			const [checkbox1, checkbox2] = screen.getAllByRole('checkbox');
			await user.click(checkbox1);
			expect(onValueChange.mock.calls.length).toBe(0);
			await user.click(checkbox2);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		// PENDING(radio): needs Radio and RadioGroup at 1.9 with Field integration.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('disables a wrapped radio', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">let { onValueChange } = $props();</script>
					<Field.Root name="apple">
						<RadioGroup defaultValue="" {onValueChange}>
							<Field.Item disabled>
								<Radio.Root value="fuji-apple" />
							</Field.Item>
							<Field.Item>
								<Radio.Root value="gala-apple" />
							</Field.Item>
						</RadioGroup>
					</Field.Root>
				`,
				{ props: { onValueChange } },
			);
			const [radio1, radio2] = screen.getAllByRole('radio');
			await user.click(radio1);
			expect(onValueChange.mock.calls.length).toBe(0);
			await user.click(radio2);
			expect(onValueChange.mock.calls.length).toBe(1);
		});
	});

	// PENDING(checkbox): needs Checkbox and CheckboxGroup at 1.9 with Field integration.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('associates a Field.Item label with a parent checkbox', async () => {
		const { user } = await render(svelte`
			<Field.Root>
				<CheckboxGroup allValues={['a', 'b']}>
					<Field.Item>
						<Field.Label>
							<Checkbox.Root parent data-testid="parent" />
							Toggle all
						</Field.Label>
					</Field.Item>
					<Checkbox.Root value="a" data-testid="a" />
					<Checkbox.Root value="b" data-testid="b" />
				</CheckboxGroup>
			</Field.Root>
		`);

		const label = screen.getByText('Toggle all').closest('label') as HTMLLabelElement;
		const parent = screen.getByTestId('parent');

		expect(label).toHaveAttribute('for');
		expect(label.control).toHaveAttribute('type', 'checkbox');
		await user.click(screen.getByText('Toggle all'));
		expect(parent).toHaveAttribute('aria-checked', 'true');
		expect(screen.getByTestId('a')).toHaveAttribute('aria-checked', 'true');
		expect(screen.getByTestId('b')).toHaveAttribute('aria-checked', 'true');
	});
});
