// Ported from mui/base-ui packages/react/src/combobox/group-label/ComboboxGroupLabel.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Combobox.GroupLabel />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.GroupLabel, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root open>
				<Combobox.Group><Part {...partProps} bind:ref /></Combobox.Group>
			</Combobox.Root>
		`,
	}));

	describe('a11y attributes', () => {
		it('wires to group aria-labelledby', async () => {
			await render(svelte`
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Group>
								<Combobox.GroupLabel>Label</Combobox.GroupLabel>
							</Combobox.Group>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
			`);

			const group = screen.getByRole('group');
			const label = screen.getByText('Label');
			expect(group).toHaveAttribute('aria-labelledby', label.id);
		});

		it('is hidden from the accessibility tree by default', async () => {
			await render(svelte`
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Group>
								<Combobox.GroupLabel>Label</Combobox.GroupLabel>
							</Combobox.Group>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
			`);

			expect(screen.getByText('Label')).toHaveAttribute('aria-hidden', 'true');
		});

		it('allows overriding aria-hidden', async () => {
			await render(svelte`
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Group>
								<Combobox.GroupLabel aria-hidden={undefined}>Label</Combobox.GroupLabel>
							</Combobox.Group>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
			`);

			expect(screen.getByText('Label')).not.toHaveAttribute('aria-hidden');
		});

		it('uses provided id in aria-labelledby', async () => {
			await render(svelte`
			<Combobox.Root open>
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Group>
								<Combobox.GroupLabel id="test-group">Label</Combobox.GroupLabel>
							</Combobox.Group>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
			`);

			const group = screen.getByRole('group');
			expect(group).toHaveAttribute('aria-labelledby', 'test-group');
		});

		it('does not let an older label cleanup clear a newer label', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { labels } = $props();</script>
					<Combobox.Root open>
						<Combobox.Group>
							{#if labels !== 'new'}
								<Combobox.GroupLabel id="old-label">Old</Combobox.GroupLabel>
							{/if}
							{#if labels !== 'old'}
								<Combobox.GroupLabel id="new-label">New</Combobox.GroupLabel>
							{/if}
						</Combobox.Group>
					</Combobox.Root>
				`,
				{ props: { labels: 'old' } },
			);

			const group = screen.getByRole('group');
			expect(group).toHaveAttribute('aria-labelledby', 'old-label');

			await setProps({ labels: 'both' });
			expect(group).toHaveAttribute('aria-labelledby', 'new-label');

			await setProps({ labels: 'new' });
			expect(group).toHaveAttribute('aria-labelledby', 'new-label');
		});
	});
});
