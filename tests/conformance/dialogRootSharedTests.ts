// Ported from mui/base-ui packages/react/test/dialogRootSharedTests.tsx @ v1.9.0
//
// Svelte shape: fixtures take the namespace as the `parts` prop and destructure the parts from it.
import { expect, vi, describe, it } from 'vitest';
import type { AlertDialog } from '../../src/alert-dialog/index.js';
import type { Dialog, DialogRootActions } from '../../src/dialog/index.js';
import { REASONS } from '../../src/base/react/internals/reasons.js';
import { act, screen, svelte, waitFor, type createRenderer } from '../utils/index.js';

export interface DialogRootSharedTestsConfig {
	/** The component namespace to test. */
	parts: typeof Dialog | typeof AlertDialog;
	/** The `role` of the popup element. */
	popupRole: 'dialog' | 'alertdialog';
	/** Render function returned from `createRenderer`. */
	render: ReturnType<typeof createRenderer>['render'];
}

/**
 * Root behavior that Dialog and AlertDialog share. The alert mode only changes modality,
 * pointer dismissal and the popup role, so these cases run for both namespaces.
 */
export function dialogRootSharedTests(config: DialogRootSharedTestsConfig) {
	const { parts, popupRole, render } = config;
	const { createHandle } = parts as typeof Dialog;

	const queryPopup = () => screen.queryByRole(popupRole);

	describe('Dialog root shared behavior', () => {
		describe('prop: onOpenChange', () => {
			it('reports the trigger and reason when opened by a trigger and closed by a close button', async () => {
				const handleOpenChange = vi.fn();

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { parts, handleOpenChange } = $props();
							const { Root, Trigger, Portal, Popup, Close } = $derived(parts);
						</script>
						<Root onOpenChange={handleOpenChange}>
							<Trigger>Open</Trigger>
							<Portal>
								<Popup>
									<Close>Close</Close>
								</Popup>
							</Portal>
						</Root>
					`,
					{ props: { parts, handleOpenChange } },
				);

				const trigger = screen.getByRole('button', { name: 'Open' });
				await user.click(trigger);

				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					1,
					true,
					expect.objectContaining({ reason: REASONS.triggerPress, trigger }),
				);

				await user.click(screen.getByRole('button', { name: 'Close' }));

				expect(handleOpenChange).toHaveBeenCalledTimes(2);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					2,
					false,
					expect.objectContaining({ reason: REASONS.closePress, trigger }),
				);
			});
		});

		describe('prop: actionsRef', () => {
			it('unmounts the popup when the `unmount` method is called', async () => {
				const actionsRef: { current: DialogRootActions | null } = { current: null };

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { parts, actionsRef } = $props();
							const { Root, Trigger, Portal, Popup } = $derived(parts);
						</script>
						<Root
							{actionsRef}
							onOpenChange={(open, details) => {
								if (!open) {
									details.preventUnmountOnClose();
								}
							}}
						>
							<Trigger>Open</Trigger>
							<Portal>
								<Popup />
							</Portal>
						</Root>
					`,
					{ props: { parts, actionsRef } },
				);

				const trigger = screen.getByRole('button', { name: 'Open' });
				await user.click(trigger);
				expect(await screen.findByRole(popupRole)).toBeVisible();

				await user.click(trigger);
				await waitFor(() => {
					expect(trigger).toHaveAttribute('aria-expanded', 'false');
				});
				expect(screen.getByRole(popupRole, { hidden: true })).toHaveAttribute('data-closed');

				await act(async () => actionsRef.current?.unmount());

				await waitFor(() => {
					expect(screen.queryByRole(popupRole, { hidden: true })).toBe(null);
				});
			});

			it('clears manual unmount state after the `unmount` method is called', async () => {
				const actionsRef: { current: DialogRootActions | null } = { current: null };
				const state = { shouldPreventUnmount: true };

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { parts, actionsRef, state } = $props();
							const { Root, Trigger, Portal, Popup, Close } = $derived(parts);
						</script>
						<Root
							{actionsRef}
							onOpenChange={(open, details) => {
								if (!open && state.shouldPreventUnmount) {
									state.shouldPreventUnmount = false;
									details.preventUnmountOnClose();
								}
							}}
						>
							<Trigger>Open</Trigger>
							<Portal>
								<Popup>
									<Close>Close</Close>
								</Popup>
							</Portal>
						</Root>
					`,
					{ props: { parts, actionsRef, state } },
				);

				const trigger = screen.getByRole('button', { name: 'Open' });
				await user.click(trigger);
				expect(await screen.findByRole(popupRole)).toBeVisible();

				await user.click(screen.getByRole('button', { name: 'Close' }));
				await waitFor(() => {
					expect(trigger).toHaveAttribute('aria-expanded', 'false');
				});
				expect(screen.getByRole(popupRole, { hidden: true })).toHaveAttribute('data-closed');

				await act(async () => actionsRef.current?.unmount());
				await waitFor(() => {
					expect(screen.queryByRole(popupRole, { hidden: true })).toBe(null);
				});

				// The next close unmounts on its own again.
				await user.click(trigger);
				expect(await screen.findByRole(popupRole)).toBeVisible();

				await user.click(screen.getByRole('button', { name: 'Close' }));
				await waitFor(() => {
					expect(screen.queryByRole(popupRole, { hidden: true })).toBe(null);
				});
			});

			it('closes the popup when the `close` method is called', async () => {
				const actionsRef: { current: DialogRootActions | null } = { current: null };
				const handleOpenChange = vi.fn();

				await render(
					svelte`
						<script lang="ts">
							let { parts, actionsRef, handleOpenChange } = $props();
							const { Root, Portal, Popup } = $derived(parts);
						</script>
						<Root defaultOpen {actionsRef} onOpenChange={handleOpenChange}>
							<Portal>
								<Popup />
							</Portal>
						</Root>
					`,
					{ props: { parts, actionsRef, handleOpenChange } },
				);

				expect(screen.getByRole(popupRole)).toBeVisible();

				await act(async () => actionsRef.current?.close());

				await waitFor(() => {
					expect(queryPopup()).toBe(null);
				});
				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					1,
					false,
					expect.objectContaining({ reason: REASONS.imperativeAction }),
				);
			});
		});

		describe('imperative actions on the handle', () => {
			it('opens with a payload set programmatically', async () => {
				const handle = createHandle<number>();
				await render(
					svelte`
						<script lang="ts">
							let { parts, handle } = $props();
							const { Root, Trigger, Portal, Popup } = $derived(parts);
						</script>
						<div>
							<Trigger {handle} id="trigger-1" payload={1}>Trigger 1</Trigger>
							<Trigger {handle} id="trigger-2" payload={2}>Trigger 2</Trigger>
							<Root {handle}>
								{#snippet children({ payload })}
									<Portal>
										<Popup data-testid="content">{payload}</Popup>
									</Portal>
								{/snippet}
							</Root>
						</div>
					`,
					{ props: { parts, handle } },
				);

				const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });
				const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
				expect(queryPopup()).toBe(null);

				await act(() => handle.openWithPayload(8));
				await waitFor(() => {
					expect(queryPopup()).not.toBe(null);
				});

				expect(screen.getByTestId('content')).toHaveTextContent('8');
				expect(trigger1).toHaveAttribute('aria-expanded', 'false');
				expect(trigger2).toHaveAttribute('aria-expanded', 'false');

				await act(() => handle.close());
				await waitFor(() => {
					expect(queryPopup()).toBe(null);
				});
			});
		});
	});
}
