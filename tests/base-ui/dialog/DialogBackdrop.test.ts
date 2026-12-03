// Ported from mui/base-ui packages/react/src/dialog/backdrop/DialogBackdrop.test.tsx @ v1.9.0
import { expect, describe, it } from 'vitest';
import { Dialog } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Dialog.Backdrop />', () => {
	const { render } = createRenderer();

	describeConformance(Dialog.Backdrop, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Dialog.Root open modal={false}><Part {...partProps} bind:ref /></Dialog.Root>
		`,
	}));

	it('has role="presentation"', async () => {
		await render(svelte`
			<Dialog.Root open>
				<Dialog.Backdrop data-testid="backdrop" />
			</Dialog.Root>
		`);

		expect(screen.getByTestId('backdrop')).toHaveAttribute('role', 'presentation');
	});

	describe('prop: forceRender', () => {
		it('renders only the root backdrop by default', async () => {
			const App = svelte`
				<script lang="ts">let nestedOpen = $state(true);</script>
				<Dialog.Root open>
					<Dialog.Backdrop data-testid="root-backdrop" />
					<Dialog.Portal>
						<Dialog.Popup>
							Root dialog
							<Dialog.Root open={nestedOpen} onOpenChange={(value) => (nestedOpen = value)}>
								<Dialog.Backdrop data-testid="nested-backdrop" />
								<Dialog.Portal>
									<Dialog.Popup>Nested dialog</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`;

			await render(App);

			expect(screen.getByTestId('root-backdrop')).not.toBe(null);
			expect(screen.queryByTestId('nested-backdrop')).toBe(null);
		});

		it('always renders by default when not nested', async () => {
			await render(svelte`
				<Dialog.Root open>
					<Dialog.Backdrop data-testid="backdrop" />
					<Dialog.Portal>
						<Dialog.Popup>Content</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`);

			expect(screen.getByTestId('backdrop')).not.toBe(null);
		});

		it('renders only the root backdrop with multiple nesting levels', async () => {
			const App = svelte`
				<script lang="ts">
					let level2Open = $state(true);
					let level3Open = $state(true);
				</script>
				<Dialog.Root open>
					<Dialog.Backdrop data-testid="level-1-backdrop" />
					<Dialog.Portal>
						<Dialog.Popup>
							Level 1 dialog
							<Dialog.Root open={level2Open} onOpenChange={(value) => (level2Open = value)}>
								<Dialog.Backdrop data-testid="level-2-backdrop" />
								<Dialog.Portal>
									<Dialog.Popup>
										Level 2 dialog
										<Dialog.Root open={level3Open} onOpenChange={(value) => (level3Open = value)}>
											<Dialog.Backdrop data-testid="level-3-backdrop" />
											<Dialog.Portal>
												<Dialog.Popup>Level 3 dialog</Dialog.Popup>
											</Dialog.Portal>
										</Dialog.Root>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`;

			await render(App);

			expect(screen.getByTestId('level-1-backdrop')).not.toBe(null);
			expect(screen.queryByTestId('level-2-backdrop')).toBe(null);
			expect(screen.queryByTestId('level-3-backdrop')).toBe(null);
		});

		it('always renders when true', async () => {
			const App = svelte`
				<script lang="ts">
					let level2Open = $state(true);
					let level3Open = $state(true);
				</script>
				<Dialog.Root open>
					<Dialog.Backdrop data-testid="level-1-backdrop" forceRender />
					<Dialog.Portal>
						<Dialog.Popup>
							Level 1 dialog
							<Dialog.Root open={level2Open} onOpenChange={(value) => (level2Open = value)}>
								<Dialog.Backdrop data-testid="level-2-backdrop" forceRender />
								<Dialog.Portal>
									<Dialog.Popup>
										Level 2 dialog
										<Dialog.Root open={level3Open} onOpenChange={(value) => (level3Open = value)}>
											<Dialog.Backdrop data-testid="level-3-backdrop" forceRender />
											<Dialog.Portal>
												<Dialog.Popup>Level 3 dialog</Dialog.Popup>
											</Dialog.Portal>
										</Dialog.Root>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`;

			await render(App);

			expect(screen.getByTestId('level-1-backdrop')).not.toBe(null);
			expect(screen.getByTestId('level-2-backdrop')).not.toBe(null);
			expect(screen.getByTestId('level-3-backdrop')).not.toBe(null);
		});
	});
});
