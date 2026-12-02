// Ported from mui/base-ui packages/react/src/menu/root/MenuRoot.triggerless.test.tsx @ v1.9.0
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import {
	act,
	createRenderer,
	resetBrowserPointer,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';
import TriggerRegistrationDemo from './fixtures/TriggerRegistrationDemo.svelte';

describe('<Menu.Root /> without a trigger', () => {
	const { render } = createRenderer();

	beforeEach(resetBrowserPointer);
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	async function focusItem(name: string) {
		const item = await screen.findByRole('menuitem', { name });
		await act(async () => item.focus());
		return item;
	}

	describe.each(['ltr', 'rtl'] as const)('%s', (direction) => {
		it.each([false, true])(
			'keeps nested Escape and focus local, keepMounted=%s',
			async (keepMounted) => {
				const changed = vi.fn();
				const { user } = await render(
					svelte`
						<script lang="ts">
							import Popup from './fixtures/TriggerlessPopup.svelte';
							import Submenu from './fixtures/TriggerlessSubmenu.svelte';
							let { direction, keepMounted, changed } = $props();
						</script>
						<DirectionProvider {direction}>
							<Menu.Root defaultOpen modal={false} onOpenChange={changed}>
								<Popup {keepMounted}>
									<Submenu label="More">
										<Menu.Item>Leaf</Menu.Item>
									</Submenu>
								</Popup>
							</Menu.Root>
						</DirectionProvider>
					`,
					{ props: { direction, keepMounted, changed } },
				);
				const more = await focusItem('More');
				const root = screen.getByRole('menu');
				const openKey = direction === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}';
				await user.keyboard(openKey);
				await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Leaf' })).toHaveFocus());
				expect(changed).not.toHaveBeenCalled();
				expect(root).toHaveAttribute('data-open');

				await user.keyboard('{Escape}');
				await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Leaf' })).toBeNull());
				expect(more).toHaveFocus();
				expect(changed).not.toHaveBeenCalled();
				await user.keyboard('{Escape}');
				await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
				expect(changed).toHaveBeenCalledExactlyOnceWith(
					false,
					expect.objectContaining({ reason: 'escape-key' }),
				);
				expect(root.isConnected).toBe(keepMounted);
			},
		);
	});

	it.each([false, true])(
		'supports an external anchor across reopen, keepMounted=%s',
		async (keepMounted) => {
			const changed = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">
						import Submenu from './fixtures/TriggerlessSubmenu.svelte';
						let { keepMounted, changed } = $props();
						let anchor = $state<HTMLButtonElement | null>(null);
					</script>
					<button type="button" onclick={(event) => (anchor = event.currentTarget)}>Open</button>
					<Menu.Root
						open={Boolean(anchor)}
						onOpenChange={(open, details) => {
							changed(open, details.reason);
							if (!open) {
								anchor = null;
							}
						}}
					>
						<Menu.Portal {keepMounted}>
							<Menu.Positioner {anchor}>
								<Menu.Popup>
									<Submenu label="More">
										<Menu.Item>Nested</Menu.Item>
									</Submenu>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { keepMounted, changed } },
			);
			const anchor = screen.getByRole('button', { name: 'Open' });
			// Open the submenu before the parent's deferred focus runs, then honor any frame
			// cancellations so stale parent work cannot mask a canceled submenu focus request.
			const frameCallbacks = new Map<number, FrameRequestCallback>();
			let frameId = 0;
			const requestFrame = vi
				.spyOn(window, 'requestAnimationFrame')
				.mockImplementation((callback) => {
					frameId += 1;
					frameCallbacks.set(frameId, callback);
					return frameId;
				});
			const cancelFrame = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
				frameCallbacks.delete(id);
			});
			onTestFinished(() => {
				requestFrame.mockRestore();
				cancelFrame.mockRestore();
			});

			async function advanceFrame() {
				await act(async () => {
					for (const [id, callback] of Array.from(frameCallbacks)) {
						if (frameCallbacks.delete(id)) {
							callback(performance.now());
						}
					}
				});
			}

			async function openAndSelect() {
				await user.click(anchor);
				await focusItem('More');
				await user.keyboard('{ArrowRight}');
				const nested = await screen.findByRole('menuitem', { name: 'Nested' });
				await advanceFrame();
				await advanceFrame();
				await waitFor(() => expect(nested).toHaveFocus());
				expect(changed).not.toHaveBeenCalled();
				await user.click(nested);
				await advanceFrame();
				await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
				expect(changed).toHaveBeenCalledExactlyOnceWith(false, 'item-press');
				await waitFor(() => expect(anchor).toHaveFocus());
				changed.mockClear();
			}
			await openAndSelect();
			await openAndSelect();
		},
	);

	it.each(['click', 'hover'] as const)(
		'closes a sibling submenu without closing the root on %s',
		async (method) => {
			const changed = vi.fn();
			const firstChanged = vi.fn();
			const { user } = await render(
				svelte`
					<script lang="ts">
						import Popup from './fixtures/TriggerlessPopup.svelte';
						import Submenu from './fixtures/TriggerlessSubmenu.svelte';
						let { changed, firstChanged, openOnHover } = $props();
					</script>
					<Menu.Root defaultOpen modal={false} onOpenChange={changed}>
						<Popup>
							<Submenu label="First" onOpenChange={firstChanged} {openOnHover}>
								<Menu.Item>First item</Menu.Item>
							</Submenu>
							<Submenu label="Second" {openOnHover}>
								<Menu.Item>Second item</Menu.Item>
							</Submenu>
						</Popup>
					</Menu.Root>
				`,
				{ props: { changed, firstChanged, openOnHover: method === 'hover' } },
			);
			await user[method](await focusItem('First'));
			await screen.findByRole('menuitem', { name: 'First item' });
			firstChanged.mockClear();
			await user[method](screen.getByRole('menuitem', { name: 'Second' }));
			await screen.findByRole('menuitem', { name: 'Second item' });
			await waitFor(() =>
				expect(screen.queryByRole('menuitem', { name: 'First item' })).toBeNull(),
			);
			expect(firstChanged).toHaveBeenCalledExactlyOnceWith(
				false,
				expect.objectContaining({
					reason: expect.stringMatching(
						method === 'hover' ? /^(trigger-hover|sibling-open)$/ : /^sibling-open$/,
					),
				}),
			);
			expect(changed).not.toHaveBeenCalled();
		},
	);

	it('keeps an initially open submenu attached to the root', async () => {
		const changed = vi.fn();
		const completed = vi.fn();
		await render(
			svelte`
				<script lang="ts">
					import Popup from './fixtures/TriggerlessPopup.svelte';
					import Submenu from './fixtures/TriggerlessSubmenu.svelte';
					let { changed, completed } = $props();
				</script>
				<Menu.Root defaultOpen modal={false} onOpenChange={changed}>
					<Popup>
						<Submenu label="More" defaultOpen onOpenChangeComplete={completed}>
							<Menu.Item>Nested</Menu.Item>
						</Submenu>
					</Popup>
				</Menu.Root>
			`,
			{ props: { changed, completed } },
		);
		await waitFor(() => expect(completed).toHaveBeenCalledWith(true));
		expect(screen.getAllByRole('menu')).toHaveLength(2);
		expect(changed).not.toHaveBeenCalled();
	});

	it.each([false, true])(
		'preserves real trigger registration, initially present=%s',
		async (initialTrigger) => {
			const changed = vi.fn();
			const registered = vi.fn();
			const rootIds = vi.fn();
			const { user } = await render(TriggerRegistrationDemo, {
				props: { initialTrigger, changed, registered, rootIds },
			});
			await focusItem('More');
			await user.keyboard('{F2}');
			const trigger = screen.getByRole('button', { name: 'Options' });
			expect(rootIds).toHaveBeenCalled();
			for (const [nodeId, triggerNodeId, parentNodeId, triggerParentNodeId] of rootIds.mock.calls) {
				expect(triggerNodeId).toBeDefined();
				expect(nodeId).toBe(triggerNodeId);
				expect(parentNodeId).toBe(triggerParentNodeId);
			}
			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Nested' })).toHaveFocus());
			expect(changed).not.toHaveBeenCalled();
			await user.keyboard('{Escape}');
			await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Nested' })).toBeNull());
			await user.keyboard('{Escape}');
			await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
			await waitFor(() => expect(trigger).toHaveFocus());
		},
	);
});
