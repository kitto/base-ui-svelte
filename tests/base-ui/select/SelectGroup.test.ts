// Ported from mui/base-ui packages/react/src/select/group/SelectGroup.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	screen,
	svelte,
} from '../../utils/index.js';

describe('<Select.Group />', () => {
	const { render } = createRenderer();

	describeConformance(Select.Group, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open><Part {...partProps} bind:ref /></Select.Root>
		`,
	}));

	it('should render group with label', async () => {
		await render(
			svelte`
					<Select.Root open>
						<Select.Positioner>
							<Select.Group>
								<Select.GroupLabel>Fruits</Select.GroupLabel>
								<Select.Item value="apple">Apple</Select.Item>
								<Select.Item value="banana">Banana</Select.Item>
							</Select.Group>
						</Select.Positioner>
					</Select.Root>
			`,
		);

		expect(screen.getByRole('group')).toHaveAttribute('aria-labelledby');
		expect(screen.getByText('Fruits')).toBeVisible();
	});

	it('should associate label with group', async () => {
		await render(
			svelte`
					<Select.Root open>
						<Select.Positioner>
							<Select.Group>
								<Select.GroupLabel>Vegetables</Select.GroupLabel>
								<Select.Item value="carrot">Carrot</Select.Item>
								<Select.Item value="lettuce">Lettuce</Select.Item>
							</Select.Group>
						</Select.Positioner>
					</Select.Root>
			`,
		);

		const Group = screen.getByRole('group');
		const label = screen.getByText('Vegetables');
		expect(Group).toHaveAttribute('aria-labelledby', label.id);
	});
});


