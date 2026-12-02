// Ported from mui/base-ui packages/react/src/menu/group-label/MenuGroupLabel.test.tsx @ v1.9.0
import { afterEach, expect, vi, describe, it } from 'vitest';
import { Menu } from '../../../src/index.js';
import { act, createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Menu.GroupLabel />', () => {
	const { render } = createRenderer();

	afterEach(async () => {
		await act(
			() =>
				new Promise<void>((resolve) => {
					requestAnimationFrame(() => resolve());
				}),
		);
	});

	describeConformance(Menu.GroupLabel, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
		wrapper: svelte`
			<script lang="ts">
				import { setMenuGroupContext } from '../../../src/base/react/menu/group/MenuGroupContext.svelte.js';
				let { Part, partProps, ref = $bindable() } = $props();
				setMenuGroupContext(() => {});
			</script>
			<Part {...partProps} bind:ref />
		`,
	}));

	it('throws when rendered outside Menu.Group or Menu.RadioGroup', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Menu.GroupLabel />`)).rejects.toThrow(
				'Base UI: MenuGroupContext is missing. Menu group parts must be used within <Menu.Group> or <Menu.RadioGroup>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe('a11y attributes', () => {
		it('is hidden from the accessibility tree by default', async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Group>
								<Menu.GroupLabel>Test group</Menu.GroupLabel>
							</Menu.Group>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const groupLabel = screen.getByText('Test group');
			expect(groupLabel).toHaveAttribute('aria-hidden', 'true');
		});

		it('allows overriding aria-hidden', async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Group>
								<Menu.GroupLabel aria-hidden={undefined}>Test group</Menu.GroupLabel>
							</Menu.Group>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const groupLabel = screen.getByText('Test group');
			expect(groupLabel).not.toHaveAttribute('aria-hidden');
		});

		it("should reference the generated id in Group's `aria-labelledby`", async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Group>
								<Menu.GroupLabel>Test group</Menu.GroupLabel>
							</Menu.Group>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const group = screen.getByRole('group');
			const groupLabel = screen.getByText('Test group');

			expect(group).toHaveAttribute('aria-labelledby', groupLabel.id);
		});

		it("should reference the provided id in Group's `aria-labelledby`", async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Group>
								<Menu.GroupLabel id="test-group">Test group</Menu.GroupLabel>
							</Menu.Group>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const group = screen.getByRole('group');
			expect(group).toHaveAttribute('aria-labelledby', 'test-group');
		});

		it("should reference the generated id in RadioGroup's `aria-labelledby`", async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.RadioGroup>
								<Menu.GroupLabel>Test group</Menu.GroupLabel>
							</Menu.RadioGroup>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const radioGroup = screen.getByRole('group');
			const groupLabel = screen.getByText('Test group');

			expect(radioGroup).toHaveAttribute('aria-labelledby', groupLabel.id);
		});

		it("should reference the provided id in RadioGroup's `aria-labelledby`", async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.RadioGroup>
								<Menu.GroupLabel id="test-group">Test group</Menu.GroupLabel>
							</Menu.RadioGroup>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const radioGroup = screen.getByRole('group');
			expect(radioGroup).toHaveAttribute('aria-labelledby', 'test-group');
		});

		it('should support GroupLabel when RadioGroup is rendered as Group', async () => {
			await render(svelte`
			<Menu.Root open>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Group>
								{#snippet render(props)}
									<Menu.RadioGroup {...props} />
								{/snippet}
								<Menu.GroupLabel>Test group</Menu.GroupLabel>
							</Menu.Group>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			`);

			const radioGroup = screen.getByRole('group');
			const groupLabel = screen.getByText('Test group');

			expect(radioGroup).toHaveAttribute('aria-labelledby', groupLabel.id);
		});

		it('does not let an older label cleanup clear a newer label', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { labels } = $props();</script>
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Group>
										{#if labels !== 'new'}
											<Menu.GroupLabel id="old-label">Old</Menu.GroupLabel>
										{/if}
										{#if labels !== 'old'}
											<Menu.GroupLabel id="new-label">New</Menu.GroupLabel>
										{/if}
									</Menu.Group>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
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
