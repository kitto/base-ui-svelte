// Ported from mui/base-ui packages/react/src/combobox/group/ComboboxGroup.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Combobox.Group />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Group, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root open><Part {...partProps} bind:ref /></Combobox.Root>
		`,
	}));

	it('should render group with label', async () => {
		await render(svelte`
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Group>
							<Combobox.GroupLabel>Fruits</Combobox.GroupLabel>
							<Combobox.Item value="apple">Apple</Combobox.Item>
							<Combobox.Item value="banana">Banana</Combobox.Item>
						</Combobox.Group>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby');
		expect(screen.getByText('Fruits')).toBeVisible();
	});

	it('should associate label with group', async () => {
		await render(svelte`
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Group>
							<Combobox.GroupLabel>Vegetables</Combobox.GroupLabel>
							<Combobox.Item value="carrot">Carrot</Combobox.Item>
							<Combobox.Item value="lettuce">Lettuce</Combobox.Item>
						</Combobox.Group>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		const Group = screen.getByRole('group');
		const label = screen.getByText('Vegetables');
		expect(Group).toHaveAttribute('aria-labelledby', label.id);
	});
});
