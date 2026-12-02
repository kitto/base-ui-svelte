// Ported from mui/base-ui packages/react/src/combobox/item-indicator/ComboboxItemIndicator.test.tsx @ v1.9.0
import { describe, it, expect } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte, waitFor } from '../../utils/index.js';

describe('<Combobox.ItemIndicator />', () => {
	const { render } = createRenderer();

	const TestComponent = svelte`
		<script lang="ts">let { value, keepMounted } = $props();</script>
		<Combobox.Root {value} open>
			<Combobox.Input />
			<Combobox.Portal>
				<Combobox.Positioner>
					<Combobox.Popup>
						<Combobox.List>
							<Combobox.Item value="a">
								a
								<Combobox.ItemIndicator {keepMounted} data-testid="indicator" />
							</Combobox.Item>
							<Combobox.Item value="b">b</Combobox.Item>
						</Combobox.List>
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	`;

	describeConformance(Combobox.ItemIndicator, () => ({
		refInstanceof: window.HTMLSpanElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root>
				<Combobox.Item><Part keepMounted {...partProps} bind:ref /></Combobox.Item>
			</Combobox.Root>
		`,
	}));

	it('updates a mounted indicator when its item becomes unselected', async () => {
		const { user } = await render(svelte`
			<Combobox.Root defaultOpen defaultValue="apple">
				<Combobox.Input />
				<Combobox.Portal keepMounted>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Item value="apple">
									apple
									<Combobox.ItemIndicator keepMounted data-testid="apple-indicator" />
								</Combobox.Item>
								<Combobox.Item value="banana">banana</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.getByTestId('apple-indicator')).toHaveAttribute('data-selected');

		await user.click(screen.getByRole('option', { name: 'banana' }));

		expect(screen.getByTestId('apple-indicator')).not.toHaveAttribute('data-selected');
	});

	it('mounts only while selected when keepMounted is false', async () => {
		const { setProps } = await render(TestComponent, {
			props: { value: 'b', keepMounted: undefined },
		});

		expect(screen.queryByTestId('indicator')).toBe(null);

		await setProps({ value: 'a' });

		const indicator = screen.getByTestId('indicator');
		expect(indicator).toHaveAttribute('data-selected');
		expect(indicator).toHaveAttribute('aria-hidden', 'true');
		expect(indicator).not.toHaveAttribute('selected');

		await setProps({ value: 'b' });

		expect(screen.queryByTestId('indicator')).toBe(null);

		await setProps({ value: 'a' });

		expect(screen.getByTestId('indicator')).toHaveAttribute('data-selected');
	});

	it('preserves the kept-mounted element across selection changes', async () => {
		const { setProps } = await render(TestComponent, { props: { value: 'b', keepMounted: true } });
		const indicator = screen.getByTestId('indicator');

		expect(indicator).not.toHaveAttribute('data-selected');

		await setProps({ value: 'a' });

		expect(screen.getByTestId('indicator')).toBe(indicator);
		expect(indicator).toHaveAttribute('data-selected');

		await setProps({ value: 'b' });

		expect(screen.getByTestId('indicator')).toBe(indicator);
		expect(indicator).not.toHaveAttribute('data-selected');
		await waitFor(() => {
			expect(indicator).not.toHaveAttribute('data-ending-style');
		});

		await setProps({ value: 'a' });

		expect(screen.getByTestId('indicator')).toBe(indicator);
		expect(indicator).toHaveAttribute('data-selected');
	});
});
