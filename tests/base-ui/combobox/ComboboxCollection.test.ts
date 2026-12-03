// Ported from mui/base-ui packages/react/src/combobox/collection/ComboboxCollection.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { createRenderer, expectEmptyDOMElement, screen, svelte } from '../../utils/index.js';

describe('<Combobox.Collection />', () => {
	const { render } = createRenderer();

	it('renders filtered items', async () => {
		await render(svelte`
			<Combobox.Root items={['alpha', 'beta', 'alpine']} defaultOpen>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Collection>
									{#snippet children(item: string)}
										<Combobox.Item value={item} data-testid={'item-' + item}>
											{item}
										</Combobox.Item>
									{/snippet}
								</Combobox.Collection>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.getByTestId('item-alpha')).not.toBe(null);
		expect(screen.getByTestId('item-beta')).not.toBe(null);
		expect(screen.getByTestId('item-alpine')).not.toBe(null);
	});

	it('renders nothing when a nested group does not provide items', async () => {
		await render(svelte`
			<Combobox.Root defaultOpen>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List>
								<Combobox.Group data-testid="group">
									<Combobox.Collection>
										{#snippet children(item: string)}<span>{item}</span>{/snippet}
									</Combobox.Collection>
								</Combobox.Group>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expectEmptyDOMElement(screen.getByTestId('group'));
	});

	it('renders the items a group receives after it mounts', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { groupItems } = $props();</script>
				<Combobox.Root items={['root-a', 'root-b']} defaultOpen>
					<Combobox.Input />
					<Combobox.Portal>
						<Combobox.Positioner>
							<Combobox.Popup>
								<Combobox.List>
									<Combobox.Group items={groupItems} data-testid="group">
										<Combobox.Collection>
											{#snippet children(item: string)}<span>{item}</span>{/snippet}
										</Combobox.Collection>
									</Combobox.Group>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>
			`,
			{ props: { groupItems: undefined as string[] | undefined } },
		);

		expect(screen.getByTestId('group')).toHaveTextContent('root-aroot-b');

		await setProps({ groupItems: ['group-a'] });

		expect(screen.getByTestId('group')).toHaveTextContent(/^group-a$/);
	});
});
