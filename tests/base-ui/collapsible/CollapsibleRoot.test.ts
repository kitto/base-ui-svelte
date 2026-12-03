// Ported from mui/base-ui packages/react/src/collapsible/root/CollapsibleRoot.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Collapsible } from '../../../src/index.js';
import type { CollapsibleRootChangeEventDetails } from '../../../src/index.js';
import { createRenderer, describeConformance, isJSDOM, screen, svelte } from '../../utils/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';

const PANEL_CONTENT = 'This is panel content';

const Basic = svelte`
	<script lang="ts">let { panelContent, ...props } = $props();</script>
	<Collapsible.Root {...props}>
		<Collapsible.Trigger>Trigger</Collapsible.Trigger>
		<Collapsible.Panel>{panelContent}</Collapsible.Panel>
	</Collapsible.Root>
`;

describe('<Collapsible.Root />', () => {
	const { render } = createRenderer();

	describeConformance(Collapsible.Root, () => ({
		render,
		refInstanceof: window.HTMLDivElement,
	}));

	describe('ARIA attributes', () => {
		it('sets ARIA attributes', async () => {
			await render(svelte`
				<Collapsible.Root defaultOpen>
					<Collapsible.Trigger />
					<Collapsible.Panel data-testid="panel" />
				</Collapsible.Root>
			`);

			const trigger = screen.getByRole('button');
			const panel = screen.getByTestId('panel');

			expect(trigger).toHaveAttribute('aria-expanded');
			expect(trigger).toHaveAttribute('aria-controls');
			expect(trigger.getAttribute('aria-controls')).toBe(panel.getAttribute('id'));
		});

		it('references manual panel id in trigger aria-controls', async () => {
			await render(svelte`
				<Collapsible.Root defaultOpen>
					<Collapsible.Trigger />
					<Collapsible.Panel id="custom-panel-id" data-testid="panel" />
				</Collapsible.Root>
			`);

			const trigger = screen.getByRole('button');
			const panel = screen.getByTestId('panel');

			expect(trigger).toHaveAttribute('aria-controls', 'custom-panel-id');
			expect(panel).toHaveAttribute('id', 'custom-panel-id');
		});

		// Svelte: no StrictMode; the double mount it adds has no counterpart.
		it('unregisters and restores the generated panel id when the panel remounts', async () => {
			const { setProps } = await render(
				svelte`
					<script lang="ts">let { panelMounted } = $props();</script>
					<Collapsible.Root defaultOpen>
						<Collapsible.Trigger />
						{#if panelMounted}<Collapsible.Panel data-testid="panel" />{/if}
					</Collapsible.Root>
				`,
				{ props: { panelMounted: true } },
			);
			const trigger = screen.getByRole('button');

			await setProps({ panelMounted: false });
			expect(trigger).not.toHaveAttribute('aria-controls');

			await setProps({ panelMounted: true });
			expect(trigger).toHaveAttribute('aria-controls', screen.getByTestId('panel').id);
		});
	});

	describe('collapsible status', () => {
		it('disabled status', async () => {
			await render(svelte`
				<Collapsible.Root disabled>
					<Collapsible.Trigger />
					<Collapsible.Panel data-testid="panel" />
				</Collapsible.Root>
			`);

			const trigger = screen.getByRole('button');

			expect(trigger).toHaveAttribute('data-disabled');
		});

		it('does not toggle or call onOpenChange when clicked while disabled', async () => {
			const handleOpenChange = vi.fn();

			const { user } = await render(Basic, {
				props: { disabled: true, onOpenChange: handleOpenChange, panelContent: PANEL_CONTENT },
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });

			await user.click(trigger);

			expect(handleOpenChange).not.toHaveBeenCalled();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});
	});

	describe('BaseUIChangeEventDetails', () => {
		it('calls onOpenChange with eventDetails', async () => {
			const handleOpenChange = vi.fn();

			const { user } = await render(Basic, {
				props: { onOpenChange: handleOpenChange, panelContent: PANEL_CONTENT },
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			await user.click(trigger);

			expect(handleOpenChange.mock.calls.length).toBe(1);
			const [openArg, details] = handleOpenChange.mock.calls[0] as [
				boolean,
				CollapsibleRootChangeEventDetails,
			];
			expect(openArg).toBe(true);
			expect(details).not.toBe(undefined);
			expect(details.reason).toBe(REASONS.triggerPress);
			expect(details.event).toBeInstanceOf(MouseEvent);
			expect(details.isCanceled).toBe(false);
			expect(typeof details.cancel).toBe('function');
			expect(typeof details.allowPropagation).toBe('function');
		});

		it('eventDetails.cancel() prevents opening while uncontrolled', async () => {
			const handleOpenChange = vi.fn(
				(_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
					eventDetails.cancel();
				},
			);

			const { user } = await render(Basic, {
				props: { onOpenChange: handleOpenChange, panelContent: PANEL_CONTENT },
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			await user.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('eventDetails.cancel() prevents closing while uncontrolled', async () => {
			const handleOpenChange = vi.fn(
				(_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
					eventDetails.cancel();
				},
			);

			const { user } = await render(Basic, {
				props: { defaultOpen: true, onOpenChange: handleOpenChange, panelContent: PANEL_CONTENT },
			});

			const trigger = screen.getByRole('button', { name: 'Trigger' });
			await user.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
		});
	});

	describe.skipIf(isJSDOM)('open state', () => {
		it('controlled trigger presses request open and close state changes', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { panelContent } = $props();
						let open = $state(false);
					</script>
					<Collapsible.Root {open} onOpenChange={(next) => (open = next)}>
						<Collapsible.Trigger>trigger</Collapsible.Trigger>
						<Collapsible.Panel>{panelContent}</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT } },
			);

			const trigger = screen.getByRole('button', { name: 'trigger' });

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await user.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);

			await user.click(trigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		// DIVERGENCE: `open` is bindable, so the change is written back to the unbound prop and the
		// popup takes it. Base UI keeps the prop until the parent updates it.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not change controlled open state without an external update', async () => {
			const handleOpenChange = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">let { panelContent, onOpenChange } = $props();</script>
					<Collapsible.Root open={false} {onOpenChange}>
						<Collapsible.Trigger>trigger</Collapsible.Trigger>
						<Collapsible.Panel>{panelContent}</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT, onOpenChange: handleOpenChange } },
			);

			const trigger = screen.getByRole('button', { name: 'trigger' });

			await user.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('controlled mode', async () => {
			const { user } = await render(svelte`
				<script lang="ts">let open = $state(false);</script>
				<Collapsible.Root {open}>
					<Collapsible.Trigger>trigger</Collapsible.Trigger>
					<Collapsible.Panel>This is panel content</Collapsible.Panel>
				</Collapsible.Root>
				<button type="button" onclick={() => (open = !open)}>toggle</button>
			`);

			const externalTrigger = screen.getByRole('button', { name: 'toggle' });
			const trigger = screen.getByRole('button', { name: 'trigger' });

			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await user.click(externalTrigger);

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('aria-controls');

			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
			expect(screen.queryByText(PANEL_CONTENT)).toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('data-panel-open');

			await user.click(externalTrigger);

			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});

		it('uncontrolled mode', async () => {
			const { user } = await render(svelte`
				<Collapsible.Root defaultOpen={false}>
					<Collapsible.Trigger />
					<Collapsible.Panel>This is panel content</Collapsible.Panel>
				</Collapsible.Root>
			`);

			const trigger = screen.getByRole('button');

			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

			await user.pointer({ keys: '[MouseLeft]', target: trigger });

			expect(trigger).toHaveAttribute('aria-expanded', 'true');
			expect(trigger).toHaveAttribute('aria-controls');
			expect(screen.queryByText(PANEL_CONTENT)).not.toBe(null);
			expect(screen.queryByText(PANEL_CONTENT)).toBeVisible();
			expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-open');
			expect(trigger).toHaveAttribute('data-panel-open');

			await user.pointer({ keys: '[MouseLeft]', target: trigger });

			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(trigger).not.toHaveAttribute('aria-controls');
			expect(trigger).not.toHaveAttribute('data-panel-open');
			expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
		});
	});

	describe('state callbacks', () => {
		it('passes state to className and style callbacks', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">let { panelContent } = $props();</script>
					<Collapsible.Root
						data-testid="root"
						class={(state) => (state.open ? 'root-open' : 'root-closed')}
						style={(state) => ({ opacity: state.open ? 1 : 0.5 })}
					>
						<Collapsible.Trigger
							class={(state) => (state.open ? 'trigger-open' : 'trigger-closed')}
							style={(state) => ({ opacity: state.open ? 1 : 0.5 })}
						>
							Trigger
						</Collapsible.Trigger>
						<Collapsible.Panel
							keepMounted
							data-testid="panel"
							class={(state) => (state.open ? 'panel-open' : 'panel-closed')}
							style={(state) => ({ opacity: state.open ? 1 : 0.5 })}
						>
							{panelContent}
						</Collapsible.Panel>
					</Collapsible.Root>
				`,
				{ props: { panelContent: PANEL_CONTENT } },
			);

			const root = screen.getByTestId('root');
			const trigger = screen.getByRole('button', { name: 'Trigger' });
			const panel = screen.getByTestId('panel');

			expect(root).toHaveClass('root-closed');
			expect(root).toHaveStyle({ opacity: '0.5' });
			expect(trigger).toHaveClass('trigger-closed');
			expect(trigger).toHaveStyle({ opacity: '0.5' });
			expect(panel).toHaveClass('panel-closed');
			expect(panel).toHaveStyle({ opacity: '0.5' });

			await user.click(trigger);

			expect(root).toHaveClass('root-open');
			expect(root).toHaveStyle({ opacity: '1' });
			expect(trigger).toHaveClass('trigger-open');
			expect(trigger).toHaveStyle({ opacity: '1' });
			expect(panel).toHaveClass('panel-open');
			expect(panel).toHaveStyle({ opacity: '1' });
		});
	});

	describe.skipIf(isJSDOM)('keyboard interactions', () => {
		it.each([{ key: 'Enter' }, { key: 'Space' }])(
			'key: $key does not toggle or call onOpenChange when disabled',
			async ({ key }) => {
				const handleOpenChange = vi.fn();

				const { user } = await render(Basic, {
					props: { disabled: true, onOpenChange: handleOpenChange, panelContent: PANEL_CONTENT },
				});

				const trigger = screen.getByRole('button');

				await user.keyboard('[Tab]');
				expect(trigger).not.toHaveFocus();

				await user.keyboard(`[${key}]`);

				expect(handleOpenChange).not.toHaveBeenCalled();
				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
			},
		);

		it.each([{ key: 'Enter' }, { key: 'Space' }])(
			'key: $key should toggle the Collapsible',
			async ({ key }) => {
				const { user } = await render(Basic, {
					props: { defaultOpen: false, panelContent: PANEL_CONTENT },
				});

				const trigger = screen.getByRole('button');

				expect(trigger).not.toHaveAttribute('aria-controls');
				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(screen.queryByText(PANEL_CONTENT)).toBe(null);

				await user.keyboard('[Tab]');
				expect(trigger).toHaveFocus();
				await user.keyboard(`[${key}]`);

				expect(trigger).toHaveAttribute('aria-controls');
				expect(trigger).toHaveAttribute('aria-expanded', 'true');
				expect(trigger).toHaveAttribute('data-panel-open');
				expect(screen.queryByText(PANEL_CONTENT)).toBeVisible();
				expect(screen.queryByText(PANEL_CONTENT)).toHaveAttribute('data-open');

				await user.keyboard(`[${key}]`);

				expect(trigger).not.toHaveAttribute('aria-controls');
				expect(trigger).toHaveAttribute('aria-expanded', 'false');
				expect(trigger).not.toHaveAttribute('data-panel-open');
				expect(screen.queryByText(PANEL_CONTENT)).toBe(null);
			},
		);
	});
});
