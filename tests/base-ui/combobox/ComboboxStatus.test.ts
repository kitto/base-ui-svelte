// Ported from mui/base-ui packages/react/src/combobox/status/ComboboxStatus.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Combobox } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte, waitFor } from '../../utils/index.js';
import { INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY } from '../../../src/base/react/internals/useInitialLiveRegionTextMutation.svelte.js';

describe('<Combobox.Status />', () => {
	const { render } = createRenderer();

	describeConformance(Combobox.Status, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Combobox.Root><Part {...partProps} bind:ref /></Combobox.Root>
		`,
	}));

	it('renders only when open', async () => {
		const { user } = await render(svelte`
			<Combobox.Root>
				<Combobox.Input data-testid="input" />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Status data-testid="status">Searching…</Combobox.Status>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`);

		expect(screen.queryByTestId('status')).toBe(null);
		await user.click(screen.getByTestId('input'));
		await waitFor(() => expect(screen.getByTestId('status')).not.toBe(null));
	});

	describe('a11y', () => {
		const { render: renderFakeTimers, clock } = createRenderer();

		clock.withFakeTimers();

		const StatusTest = svelte`
			<script lang="ts">let { text } = $props();</script>
			<Combobox.Root defaultOpen>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.Status data-testid="status">{text}</Combobox.Status>
							<Combobox.List>
								<Combobox.Item value="a">a</Combobox.Item>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		`;

		it('removes the initial text mutation after the reset delay', async () => {
			await renderFakeTimers(StatusTest, { props: { text: 'Searching…' } });

			expect(screen.getByRole('status')).toBe(screen.getByTestId('status'));
			expect(screen.getByTestId('status').textContent).toBe('Searching…⁠');

			await clock.tick(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(screen.getByTestId('status').textContent).toBe('Searching…');
		});

		it('updates content immediately after the live region has mounted', async () => {
			const { setProps } = await renderFakeTimers(StatusTest, { props: { text: undefined } });

			expect(screen.getByRole('status')).toBe(screen.getByTestId('status'));
			expect(screen.getByTestId('status')).toHaveTextContent('');

			await setProps({ text: 'Searching…' });

			expect(screen.getByTestId('status')).toHaveTextContent('Searching…');
		});

		it('preserves a custom render prop on the visible element', async () => {
			await renderFakeTimers(svelte`
				<Combobox.Root defaultOpen>
					<Combobox.Input />
					<Combobox.Portal>
						<Combobox.Positioner>
							<Combobox.Popup>
								<Combobox.Status>
									{#snippet render({ children, ...props })}<p {...props} data-testid="custom-status">{@render children?.()}</p>{/snippet}
									Searching…
								</Combobox.Status>
								<Combobox.List>
									<Combobox.Item value="a">a</Combobox.Item>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>
			`);

			expect(screen.getByTestId('custom-status').tagName).toBe('P');
			expect(screen.getByRole('status')).toBe(screen.getByTestId('custom-status'));
			expect(screen.getByTestId('custom-status').textContent).toBe('Searching…⁠');

			await clock.tick(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(screen.getByTestId('custom-status').textContent).toBe('Searching…');
		});

		it('restores the marker before unmounting during the reset delay', async () => {
			const { unmount } = await renderFakeTimers(StatusTest, { props: { text: 'Searching…' } });

			const status = screen.getByTestId('status');
			expect(status.textContent).toBe('Searching…⁠');

			unmount();

			expect(status.textContent).toBe('Searching…');
		});
	});
});
