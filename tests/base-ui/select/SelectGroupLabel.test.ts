// Ported from mui/base-ui packages/react/src/select/group-label/SelectGroupLabel.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Select } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	screen,
	svelte,
	within,
} from '../../utils/index.js';

describe('<Select.GroupLabel />', () => {
	const { render } = createRenderer();

	describeConformance(Select.GroupLabel, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Select.Root open>
				<Select.Group><Part {...partProps} bind:ref /></Select.Group>
			</Select.Root>
		`,
	}));

	it('is hidden from the accessibility tree by default', async () => {
		await render(
			svelte`
					<Select.Root open>
						<Select.Group>
							<Select.GroupLabel>Fruits</Select.GroupLabel>
						</Select.Group>
					</Select.Root>
			`,
		);

		expect(screen.getByText('Fruits')).toHaveAttribute('aria-hidden', 'true');
	});

	it('allows overriding aria-hidden', async () => {
		await render(
			svelte`
					<Select.Root open>
						<Select.Group>
							<Select.GroupLabel aria-hidden={undefined}>Fruits</Select.GroupLabel>
						</Select.Group>
					</Select.Root>
			`,
		);

		expect(screen.getByText('Fruits')).not.toHaveAttribute('aria-hidden');
	});

	it('throws a descriptive error when rendered outside <Select.Group>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(
					svelte`
							<Select.Root open>
								<Select.GroupLabel />
							</Select.Root>
					`,
				),
			).rejects.toThrow(
				'Base UI: SelectGroupContext is missing. SelectGroup parts must be placed within <Select.Group>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('removes the group aria-labelledby attribute when unmounted', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { labelMounted } = $props();</script>
				<Select.Root open>
					<Select.Group>
						{#if labelMounted}
							<Select.GroupLabel id="group-label">Fruits</Select.GroupLabel>
						{/if}
					</Select.Group>
				</Select.Root>
			`,
			{ props: { labelMounted: true } },
		);

		const group = screen.getByRole('group');
		expect(group).toHaveAttribute('aria-labelledby', 'group-label');

		await setProps({ labelMounted: false });

		expect(screen.queryByText('Fruits')).toBe(null);
		expect(group).not.toHaveAttribute('aria-labelledby');
	});

	it('does not let an older label cleanup clear a newer label', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { labels } = $props();</script>
				<Select.Root open>
					<Select.Group>
						{#if labels !== 'new'}
							<Select.GroupLabel id="old-label">Old</Select.GroupLabel>
						{/if}
						{#if labels !== 'old'}
							<Select.GroupLabel id="new-label">New</Select.GroupLabel>
						{/if}
					</Select.Group>
				</Select.Root>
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

	// DIVERGENCE: the test swaps React callback refs and asserts the old one is called with `null`
	// and the new one with the element. `ref` is a bindable element in Svelte, so there is no
	// callback to swap (DIVERGENCES.md, All modules).
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('updates explicit and generated ids independently of ref churn', () => {});

	// Svelte has no Strict Mode; the replace and unmount sequence still runs.
	it('replaces and unregisters its label in Strict Mode', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">let { labelId } = $props();</script>
				<Select.Root open>
					<Select.Group>
						{#key labelId}
							{#if labelId}
								<Select.GroupLabel id={labelId}>{labelId}</Select.GroupLabel>
							{/if}
						{/key}
					</Select.Group>
				</Select.Root>
			`,
			{ props: { labelId: 'first-label' as string | undefined } },
		);

		const group = screen.getByRole('group');
		expect(group).toHaveAttribute('aria-labelledby', 'first-label');

		await setProps({ labelId: 'second-label' });
		expect(group).toHaveAttribute('aria-labelledby', 'second-label');

		await setProps({ labelId: undefined });
		expect(group).not.toHaveAttribute('aria-labelledby');
	});
});
