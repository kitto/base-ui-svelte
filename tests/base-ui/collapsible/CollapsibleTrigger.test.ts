// Ported from mui/base-ui packages/react/src/collapsible/trigger/CollapsibleTrigger.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Collapsible } from '../../../src/index.js';
import { createRenderer, describeConformance, screen, svelte } from '../../utils/index.js';

describe('<Collapsible.Trigger />', () => {
	const { render } = createRenderer();

	it('throws when rendered outside a Collapsible.Root', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(render(svelte`<Collapsible.Trigger />`)).rejects.toThrow(
				'Base UI: CollapsibleRootContext is missing. Collapsible parts must be placed within <Collapsible.Root>.',
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describeConformance(Collapsible.Trigger, () => ({
		refInstanceof: window.HTMLButtonElement,
		testRenderPropWith: 'button',
		button: true,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Collapsible.Root><Part {...partProps} bind:ref /></Collapsible.Root>
		`,
	}));

	it('renders the disabled attribute when disabled', async () => {
		await render(svelte`
			<Collapsible.Root disabled>
				<Collapsible.Trigger>Trigger</Collapsible.Trigger>
			</Collapsible.Root>
		`);

		const trigger = screen.getByRole('button', { name: 'Trigger' });
		expect(trigger).toBeDisabled();
		expect(trigger).not.toHaveAttribute('aria-disabled');
	});

	it('removes a disabled non-native trigger from the tab order', async () => {
		const { user } = await render(svelte`
			<Collapsible.Root disabled>
				<Collapsible.Trigger nativeButton={false} render="span">Trigger</Collapsible.Trigger>
			</Collapsible.Root>
		`);

		const trigger = screen.getByRole('button', { name: 'Trigger' });
		expect(trigger).toHaveAttribute('aria-disabled', 'true');
		expect(trigger).toHaveAttribute('tabindex', '-1');
		expect(trigger).not.toHaveAttribute('disabled');

		await user.keyboard('[Tab]');
		expect(trigger).not.toHaveFocus();
	});

	it('forwards the id prop', async () => {
		await render(svelte`
			<Collapsible.Root>
				<Collapsible.Trigger id="custom-trigger-id">Trigger</Collapsible.Trigger>
			</Collapsible.Root>
		`);

		expect(screen.getByRole('button', { name: 'Trigger' })).toHaveAttribute(
			'id',
			'custom-trigger-id',
		);
	});
});
