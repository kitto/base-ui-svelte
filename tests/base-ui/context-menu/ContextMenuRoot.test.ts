// Ported from mui/base-ui packages/react/src/context-menu/root/ContextMenuRoot.test.tsx @ v1.9.0
// `render={<button />}` is `render="button"`; style objects are style strings.
import { vi, expect, describe, beforeEach, it } from 'vitest';
import { REASONS } from '../../../src/base/react/internals/reasons.js';
import {
	createRenderer,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

vi.mock('../../../src/base/utils/platform/index.js', async () => {
	const actual = await vi.importActual<typeof import('../../../src/base/utils/platform/index.js')>(
		'../../../src/base/utils/platform/index.js',
	);

	return {
		...actual,
		platform: {
			...actual.platform,
			os: { ...actual.platform.os, mac: true, apple: true },
		},
	};
});

describe('<ContextMenu.Root />', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render, clock } = createRenderer({
		clockOptions: {
			shouldAdvanceTime: true,
		},
	});

	describe('interactions', () => {
		clock.withFakeTimers();

		it('closes nested submenus when releasing the context menu pointer over an item', async () => {
			const rootOnOpenChange = vi.fn();
			const submenuOnOpenChange = vi.fn();

			const { user } = await render(
				svelte`
					<script lang="ts">let { rootOnOpenChange, submenuOnOpenChange } = $props();</script>
					<ContextMenu.Root onOpenChange={rootOnOpenChange}>
						<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup data-testid="context-root-popup">
									<ContextMenu.SubmenuRoot defaultOpen onOpenChange={submenuOnOpenChange}>
										<ContextMenu.SubmenuTrigger delay={1} data-testid="context-submenu-trigger">
											More options
										</ContextMenu.SubmenuTrigger>
										<ContextMenu.Portal>
											<ContextMenu.Positioner>
												<ContextMenu.Popup data-testid="context-submenu-popup">
													<ContextMenu.Item data-testid="context-submenu-item">
														Deep action
													</ContextMenu.Item>
												</ContextMenu.Popup>
											</ContextMenu.Positioner>
										</ContextMenu.Portal>
									</ContextMenu.SubmenuRoot>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				`,
				{ props: { rootOnOpenChange, submenuOnOpenChange } },
			);

			const trigger = screen.getByTestId('context-trigger');

			fireEvent.contextMenu(trigger, { clientX: 10, clientY: 10, button: 2 });
			await flushMicrotasks();

			await screen.findByTestId('context-root-popup');

			const submenuTrigger = screen.getByTestId('context-submenu-trigger');
			await user.hover(submenuTrigger);

			await screen.findByTestId('context-submenu-popup');

			const submenuItem = screen.getByTestId('context-submenu-item');
			fireEvent.mouseUp(submenuItem, { button: 2 });
			await flushMicrotasks();

			await waitFor(() => {
				expect(screen.queryByTestId('context-submenu-popup')).toBe(null);
			});

			await waitFor(() => {
				expect(screen.queryByTestId('context-root-popup')).toBe(null);
			});

			expect(submenuOnOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(submenuOnOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
			expect(rootOnOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(rootOnOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
		});

		it('does not activate a submenu trigger when releasing the context menu pointer over it', async () => {
			const submenuOnOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { submenuOnOpenChange } = $props();</script>
					<ContextMenu.Root>
						<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup data-testid="context-root-popup">
									<ContextMenu.SubmenuRoot onOpenChange={submenuOnOpenChange}>
										<ContextMenu.SubmenuTrigger
											data-testid="context-submenu-trigger"
											openOnHover={false}
										>
											More options
										</ContextMenu.SubmenuTrigger>
										<ContextMenu.Portal>
											<ContextMenu.Positioner>
												<ContextMenu.Popup data-testid="context-submenu-popup">
													<ContextMenu.Item>Deep action</ContextMenu.Item>
												</ContextMenu.Popup>
											</ContextMenu.Positioner>
										</ContextMenu.Portal>
									</ContextMenu.SubmenuRoot>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				`,
				{ props: { submenuOnOpenChange } },
			);

			const trigger = screen.getByTestId('context-trigger');
			fireEvent.contextMenu(trigger, { clientX: 20, clientY: 20, button: 2 });
			await screen.findByTestId('context-root-popup');

			fireEvent.pointerMove(document.body, { clientX: 24, clientY: 24 });
			fireEvent.mouseUp(screen.getByTestId('context-submenu-trigger'), {
				button: 2,
				clientX: 24,
				clientY: 24,
			});
			await flushMicrotasks();

			expect(screen.queryByTestId('context-submenu-popup')).toBe(null);
			expect(submenuOnOpenChange).not.toHaveBeenCalled();
		});

		it.each([
			{ name: 'when the context menu spawns there', alignOffset: 0, point: 12 },
			{ name: 'when alignOffset is negative', alignOffset: -5, point: 18 },
		])('ignores mouseup directly under the cursor $name', async ({ alignOffset, point }) => {
			const onOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onOpenChange, alignOffset } = $props();</script>
					<ContextMenu.Root {onOpenChange}>
						<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner {alignOffset}>
								<ContextMenu.Popup data-testid="context-popup">
									<ContextMenu.Item data-testid="context-item">Action</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				`,
				{ props: { onOpenChange, alignOffset } },
			);

			const trigger = screen.getByTestId('context-trigger');

			fireEvent.contextMenu(trigger, { clientX: point, clientY: point, button: 2 });

			await screen.findByTestId('context-popup');
			const item = screen.getByTestId('context-item');

			fireEvent.mouseUp(item, { button: 2, clientX: point, clientY: point });

			await waitFor(() => {
				expect(screen.queryByTestId('context-popup')).not.toBe(null);
			});

			expect(onOpenChange.mock.calls.length).toBe(1);
		});

		it('allows mouseup after leaving the initial cursor point', async () => {
			const onOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onOpenChange } = $props();</script>
					<ContextMenu.Root {onOpenChange}>
						<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner alignOffset={0}>
								<ContextMenu.Popup data-testid="context-popup">
									<ContextMenu.Item data-testid="context-item">Action</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				`,
				{ props: { onOpenChange } },
			);

			const trigger = screen.getByTestId('context-trigger');

			fireEvent.contextMenu(trigger, { clientX: 20, clientY: 20, button: 2 });

			await screen.findByTestId('context-popup');
			const item = screen.getByTestId('context-item');

			fireEvent.pointerMove(document.body, { clientX: 24, clientY: 24 });
			fireEvent.mouseUp(item, { button: 2, clientX: 24, clientY: 24 });

			await waitFor(() => {
				expect(screen.queryByTestId('context-popup')).toBe(null);
			});

			expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
		});

		it('does not open when disabled', async () => {
			const onOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { onOpenChange } = $props();</script>
					<ContextMenu.Root disabled {onOpenChange}>
						<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup data-testid="context-popup">
									<ContextMenu.Item>Action</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				`,
				{ props: { onOpenChange } },
			);

			const trigger = screen.getByTestId('context-trigger');

			fireEvent.contextMenu(trigger, { clientX: 10, clientY: 10, button: 2 });
			await flushMicrotasks();

			expect(screen.queryByTestId('context-popup')).toBe(null);
			expect(onOpenChange.mock.calls.length).toBe(0);
		});
	});

	it('returns focus to the focused surface when closing with Shift+Tab', async () => {
		const { user } = await render(svelte`
			<ContextMenu.Root>
				<ContextMenu.Trigger render="button">Surface</ContextMenu.Trigger>
				<ContextMenu.Portal>
					<ContextMenu.Positioner>
						<ContextMenu.Popup>
							<ContextMenu.Item>Item</ContextMenu.Item>
						</ContextMenu.Popup>
					</ContextMenu.Positioner>
				</ContextMenu.Portal>
			</ContextMenu.Root>
		`);

		const surface = screen.getByRole('button', { name: 'Surface' });
		await user.tab();
		expect(surface).toHaveFocus();
		fireEvent.contextMenu(surface, { clientX: 20, clientY: 20, button: 2 });
		await waitFor(() => {
			expect(screen.getByRole('menu')).toHaveFocus();
		});

		await user.tab({ shift: true });
		await waitFor(() => {
			expect(screen.queryByRole('menu')).toBe(null);
		});
		expect(surface).toHaveFocus();
	});

	describe.skipIf(isJSDOM)('prop: collisionAvoidance', () => {
		it('flips to the opposite side when side: flip is set and there is no space', async () => {
			const viewportHeight = window.innerHeight;
			const anchor = {
				getBoundingClientRect: () =>
					DOMRect.fromRect({
						width: 0,
						height: 0,
						x: 100,
						y: viewportHeight - 20,
					}),
			};

			await render(
				svelte`
					<script lang="ts">let { anchor } = $props();</script>
					<div style="position: fixed; bottom: 0; left: 0; right: 0; height: 50px">
						<ContextMenu.Root open>
							<ContextMenu.Trigger data-testid="context-trigger">Surface</ContextMenu.Trigger>
							<ContextMenu.Portal>
								<!-- Anchor near the bottom of the viewport so there's no space below -->
								<ContextMenu.Positioner
									data-testid="positioner"
									collisionAvoidance={{ side: 'flip' }}
									{anchor}
								>
									<ContextMenu.Popup data-testid="context-popup" style="width: 150px; height: 100px">
										<ContextMenu.Item>Action 1</ContextMenu.Item>
										<ContextMenu.Item>Action 2</ContextMenu.Item>
										<ContextMenu.Item>Action 3</ContextMenu.Item>
									</ContextMenu.Popup>
								</ContextMenu.Positioner>
							</ContextMenu.Portal>
						</ContextMenu.Root>
					</div>
				`,
				{ props: { anchor } },
			);

			const positioner = screen.getByTestId('positioner');

			await waitFor(() => {
				// When collisionAvoidance={{ side: 'flip' }} is set and there's no space below,
				// the menu should flip to the top
				expect(positioner.getAttribute('data-side')).toBe('top');
			});
		});
	});
});
