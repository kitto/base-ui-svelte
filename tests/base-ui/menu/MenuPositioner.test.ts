// Ported from mui/base-ui packages/react/src/menu/positioner/MenuPositioner.test.tsx @ v1.9.0
import { afterEach, beforeEach, expect, vi, describe, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { Menu } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	flushMicrotasks,
	isJSDOM,
	positionerConformanceTests,
	resetBrowserPointer,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';

const useAnchorPositioningSpy = vi.hoisted(() => vi.fn());

vi.mock('../../../src/base/react/internals/useAnchorPositioning.svelte.js', async () => {
	const actual = await vi.importActual<
		typeof import('../../../src/base/react/internals/useAnchorPositioning.svelte.js')
	>('../../../src/base/react/internals/useAnchorPositioning.svelte.js');

	return {
		...actual,
		// The Svelte hook reads its parameters through a getter; record each read, like a render.
		useAnchorPositioning: ((...args: Parameters<typeof actual.useAnchorPositioning>) => {
			const [getParams, ...rest] = args;
			return actual.useAnchorPositioning(
				() => {
					const params = getParams();
					useAnchorPositioningSpy(params);
					return params;
				},
				...rest,
			);
		}) satisfies typeof actual.useAnchorPositioning,
	};
});

describe('<Menu.Positioner />', () => {
	beforeEach(resetBrowserPointer);

	const { render } = createRenderer();

	beforeEach(() => {
		useAnchorPositioningSpy.mockClear();
	});

	it('throws when rendered outside Menu.Portal', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Menu.Root open>
						<Menu.Positioner />
					</Menu.Root>
				`),
			).rejects.toThrow('Base UI: <Menu.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});

	it('enables lazy flipping for a filter menu', async () => {
		await render(svelte`
			<Menu.FilterProvider>
				<Menu.Root open>
					<Menu.Trigger>Actions</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Filter" />
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		`);

		// `'placement'` and not `true`: the filter menu locks the alignment as well as the side, so a
		// popup that flipped once does not jitter back while typing resizes it. Combobox stays on
		// `true` (side only), which is what it shipped with.
		expect(useAnchorPositioningSpy.mock.lastCall?.[0].lazyFlip).toBe('placement');
	});

	it('leaves lazy flipping off for a plain menu', async () => {
		await render(svelte`
			<Menu.Root open>
				<Menu.Trigger>Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup />
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`);

		expect(useAnchorPositioningSpy.mock.lastCall?.[0].lazyFlip).toBe(false);
	});

	describeConformance(Menu.Positioner, () => ({
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Menu.Root open>
				<Menu.Portal><Part {...partProps} bind:ref /></Menu.Portal>
			</Menu.Root>
		`,
		refInstanceof: window.HTMLDivElement,
	}));

	describe('layout viewport', () => {
		it('uses the layout viewport for a root context menu', async () => {
			await render(svelte`
				<ContextMenu.Root open>
					<ContextMenu.Portal>
						<ContextMenu.Positioner>
							<ContextMenu.Popup>Popup</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			`);

			expect(useAnchorPositioningSpy.mock.lastCall?.[0].shift).toEqual({
				crossAxis: true,
				rootBoundary: 'layoutViewport',
			});
		});

		it('disables cross-axis shifting when side collision avoidance is flip', async () => {
			await render(svelte`
				<ContextMenu.Root open>
					<ContextMenu.Portal>
						<ContextMenu.Positioner collisionAvoidance={{ side: 'flip' }}>
							<ContextMenu.Popup>Popup</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			`);

			expect(useAnchorPositioningSpy.mock.lastCall?.[0].shift).toEqual({
				crossAxis: false,
				rootBoundary: 'layoutViewport',
			});
		});

		it('preserves explicit context-menu placement and offsets', async () => {
			await render(svelte`
				<ContextMenu.Root open>
					<ContextMenu.Portal>
						<ContextMenu.Positioner side="right" align="center" sideOffset={11} alignOffset={13}>
							<ContextMenu.Popup>Popup</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			`);

			expect(useAnchorPositioningSpy.mock.lastCall?.[0]).toMatchObject({
				side: 'right',
				align: 'center',
				sideOffset: 11,
				alignOffset: 13,
			});
		});

		it('uses the visual viewport for a context menu submenu', async () => {
			await render(svelte`
				<ContextMenu.Root open>
					<ContextMenu.SubmenuRoot defaultOpen>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup>Popup</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.SubmenuRoot>
				</ContextMenu.Root>
			`);

			expect(useAnchorPositioningSpy).toHaveBeenCalled();
			expect(useAnchorPositioningSpy.mock.lastCall?.[0].shift).toBe(undefined);
		});
	});

	it('closes an open submenu with a sibling reason when its controlled parent closes', async () => {
		const onSubmenuOpenChange = vi.fn();
		const api: { closeParent?: () => void } = {};

		await render(
			svelte`
				<script lang="ts">
					let { onSubmenuOpenChange, api } = $props();
					let open = $state(true);
					api.closeParent = () => {
						open = false;
					};
				</script>
				<Menu.Root {open}>
					<Menu.Trigger>Open</Menu.Trigger>
					<Menu.Portal keepMounted>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.SubmenuRoot defaultOpen onOpenChange={onSubmenuOpenChange}>
									<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup data-testid="submenu-popup" />
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`,
			{ props: { onSubmenuOpenChange, api } },
		);
		expect(screen.queryByTestId('submenu-popup')).not.toBe(null);

		await act(async () => {
			api.closeParent?.();
		});

		await waitFor(() => {
			expect(onSubmenuOpenChange.mock.lastCall?.[0]).toBe(false);
		});
		expect(onSubmenuOpenChange.mock.lastCall?.[1].reason).toBe('sibling-open');
	});

	describe.skipIf(isJSDOM)('prop: anchor', () => {
		it('should be placed near the specified element when a ref is passed', async () => {
			await render(svelte`
				<script lang="ts">
					const anchor: { current: HTMLDivElement | null } = { current: null };
					function setAnchor(node: HTMLDivElement) {
						anchor.current = node;
						return () => {
							anchor.current = null;
						};
					}
				</script>
				<div style="margin: 50px">
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner
								side="bottom"
								align="start"
								{anchor}
								arrowPadding={0}
								data-testid="positioner"
							>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
									<Menu.Item>2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<div data-testid="anchor" style="margin-top: 100px" {@attach setAnchor}></div>
				</div>
			`);

			const positioner = screen.getByTestId('positioner');
			const anchor = screen.getByTestId('anchor');

			const anchorPosition = anchor.getBoundingClientRect();

			await flushMicrotasks();

			expect(positioner.style.getPropertyValue('transform')).toBe(
				`translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
			);
		});

		it('should be placed near the specified element when an element is passed', async () => {
			await render(svelte`
				<script lang="ts">
					let anchor = $state<HTMLDivElement | null>(null);
				</script>
				<div style="margin: 50px">
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner
								side="bottom"
								align="start"
								{anchor}
								arrowPadding={0}
								data-testid="positioner"
							>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
									<Menu.Item>2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<div data-testid="anchor" style="margin-top: 100px" bind:this={anchor}></div>
				</div>
			`);

			const positioner = screen.getByTestId('positioner');
			const anchor = screen.getByTestId('anchor');

			const anchorPosition = anchor.getBoundingClientRect();

			await flushMicrotasks();

			expect(positioner.style.getPropertyValue('transform')).toBe(
				`translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
			);
		});

		it('should be placed near the specified element when a function returning an element is passed', async () => {
			await render(svelte`
				<script lang="ts">
					let anchor = $state<HTMLDivElement | null>(null);
					const getAnchor = $derived.by(() => {
						const current = anchor;
						return () => current;
					});
				</script>
				<div style="margin: 50px">
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner
								side="bottom"
								align="start"
								anchor={getAnchor}
								arrowPadding={0}
								data-testid="positioner"
							>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
									<Menu.Item>2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<div data-testid="anchor" style="margin-top: 100px" bind:this={anchor}></div>
				</div>
			`);

			const positioner = screen.getByTestId('positioner');
			const anchor = screen.getByTestId('anchor');

			const anchorPosition = anchor.getBoundingClientRect();

			await flushMicrotasks();

			expect(positioner.style.getPropertyValue('transform')).toBe(
				`translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
			);
		});

		it('should be placed at the specified position', async () => {
			const boundingRect = {
				x: 200,
				y: 100,
				top: 100,
				left: 200,
				bottom: 100,
				right: 200,
				height: 0,
				width: 0,
				toJSON: () => {},
			};

			const virtualElement = { getBoundingClientRect: () => boundingRect };

			await render(
				svelte`
					<script lang="ts">let { virtualElement } = $props();</script>
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner
								side="bottom"
								align="start"
								anchor={virtualElement}
								arrowPadding={0}
								data-testid="positioner"
							>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
									<Menu.Item>2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				`,
				{ props: { virtualElement } },
			);

			const positioner = screen.getByTestId('positioner');
			expect(positioner.style.getPropertyValue('transform')).toBe(`translate(200px, 100px)`);
		});

		it('should accept a non-memoized function as an anchor', async () => {
			await render(svelte`
				<div style="margin: 50px">
					<Menu.Root open>
						<Menu.Portal>
							<Menu.Positioner
								side="bottom"
								align="start"
								anchor={() => null}
								arrowPadding={0}
								data-testid="positioner"
							>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
									<Menu.Item>2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</div>
			`);

			expect(screen.getByTestId('positioner')).toBeInTheDocument();
			expect(screen.getAllByRole('menuitem')).toHaveLength(2);
		});

		// `open` is bindable, so a press on the buttons outside would close the menu that Base UI
		// keeps open until the parent updates the prop: the root cancels the close instead.
		it('should react to the anchor changing from a ref to undefined and back', async () => {
			await render(svelte`
				<script lang="ts">
					const anchorRef: { current: HTMLDivElement | null } = { current: null };
					let currentAnchor = $state<{ current: HTMLDivElement | null } | undefined>(anchorRef);
					function setAnchor(node: HTMLDivElement) {
						anchorRef.current = node;
						return () => {
							anchorRef.current = null;
						};
					}
				</script>
				<div style="margin: 50px">
					<button type="button" onclick={() => (currentAnchor = undefined)}>undefined</button>
					<button type="button" onclick={() => (currentAnchor = anchorRef)}>ref</button>
					<Menu.Root open onOpenChange={(_open, details) => details.cancel()}>
						<Menu.Trigger>trigger</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner
								side="bottom"
								align="start"
								anchor={currentAnchor}
								arrowPadding={0}
								data-testid="positioner"
							>
								<Menu.Popup>
									<Menu.Item>1</Menu.Item>
									<Menu.Item>2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<div
						data-testid="anchor"
						style="margin-top: 100px; width: 10px; height: 10px"
						{@attach setAnchor}
					></div>
				</div>
			`);

			const positioner = screen.getByTestId('positioner');
			const anchorElement = screen.getByTestId('anchor');

			const setUndefinedButton = screen.getByRole('button', { name: 'undefined' });
			const setRefButton = screen.getByRole('button', { name: 'ref' });
			const trigger = screen.getByRole('button', { name: 'trigger' });

			let anchorRect = anchorElement.getBoundingClientRect();
			await flushMicrotasks();
			expect(positioner.style.getPropertyValue('transform')).toBe(
				`translate(${anchorRect.left}px, ${anchorRect.bottom}px)`,
			);

			await userEvent.click(setUndefinedButton);
			await flushMicrotasks();

			const triggerRect = trigger.getBoundingClientRect();
			expect(positioner.style.getPropertyValue('transform')).toBe(
				`translate(${Math.floor(triggerRect.left)}px, ${triggerRect.bottom}px)`,
			);

			await userEvent.click(setRefButton);
			await flushMicrotasks();

			anchorRect = anchorElement.getBoundingClientRect();
			expect(positioner.style.getPropertyValue('transform')).toBe(
				`translate(${anchorRect.left}px, ${anchorRect.bottom}px)`,
			);
		});
	});

	// PORT: Base UI renders these with vitest-browser-react to stay outside `act`. Svelte has no
	// `act`, so the shared renderer does the same job.
	describe.skipIf(isJSDOM)('prop: keepMounted', () => {
		afterEach(async () => {
			await resetBrowserPointer();
		});

		it('when keepMounted=true, should keep the content mounted when closed', async () => {
			const { userEvent: user } = await import('vitest/browser');

			await render(svelte`
				<Menu.Root modal={false}>
					<Menu.Trigger>Toggle</Menu.Trigger>
					<Menu.Portal keepMounted>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>1</Menu.Item>
								<Menu.Item>2</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Toggle' });

			expect(screen.queryByRole('menu', { hidden: true })).not.toBe(null);
			expect(screen.queryByRole('menu', { hidden: true })).toBeInaccessible();

			await user.click(trigger, { delay: 20 });
			await waitFor(() => {
				expect(screen.queryByRole('menu', { hidden: false })).not.toBe(null);
			});
			expect(screen.queryByRole('menu', { hidden: false })).not.toBeInaccessible();

			await user.click(trigger, { delay: 20 });
			await waitFor(() => {
				expect(screen.queryByRole('menu', { hidden: true })).not.toBe(null);
			});
			await waitFor(() => {
				expect(screen.queryByRole('menu', { hidden: true })).toBeInaccessible();
			});
		});

		it('when keepMounted=false, should unmount the content when closed', async () => {
			const { userEvent: user } = await import('vitest/browser');

			await render(svelte`
				<Menu.Root modal={false}>
					<Menu.Trigger>Toggle</Menu.Trigger>
					<Menu.Portal keepMounted={false}>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>1</Menu.Item>
								<Menu.Item>2</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			`);

			const trigger = screen.getByRole('button', { name: 'Toggle' });

			expect(screen.queryByRole('menu', { hidden: true })).toBe(null);

			await user.click(trigger, { delay: 20 });
			await flushMicrotasks();
			await waitFor(() => {
				expect(screen.queryByRole('menu', { hidden: false })).not.toBe(null);
			});
			expect(screen.queryByRole('menu', { hidden: false })).not.toBeInaccessible();

			await user.click(trigger, { delay: 20 });
			await waitFor(() => {
				expect(screen.queryByRole('menu', { hidden: true })).toBe(null);
			});
		});
	});

	// Svelte: upstream's `triggerStyle` and `popupStyle` objects are inline style strings here.
	describe.skipIf(isJSDOM)('Menubar parent', () => {
		it('uses bottom as the default side when the menubar is horizontal', async () => {
			let side = 'none';

			await render(
				svelte`
					<script lang="ts">let { onSide } = $props();</script>
					<Menubar>
						<Menu.Root open>
							<Menu.Trigger render="div" nativeButton={false} style="width: 72px; height: 36px">File</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner
									sideOffset={(data) => {
										onSide(data.side);
										return 0;
									}}
								>
									<Menu.Popup style="width: 52px; height: 24px">Open</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</Menubar>
				`,
				{
					props: {
						onSide: (value: string) => {
							side = value;
						},
					},
				},
			);

			expect(side).toBe('bottom');
		});

		it('uses inline-end as the default side when the menubar is vertical', async () => {
			let side = 'none';

			await render(
				svelte`
					<script lang="ts">let { onSide } = $props();</script>
					<Menubar orientation="vertical">
						<Menu.Root open>
							<Menu.Trigger render="div" nativeButton={false} style="width: 72px; height: 36px">File</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner
									sideOffset={(data) => {
										onSide(data.side);
										return 0;
									}}
								>
									<Menu.Popup style="width: 52px; height: 24px">Open</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</Menubar>
				`,
				{
					props: {
						onSide: (value: string) => {
							side = value;
						},
					},
				},
			);

			expect(side).toBe('inline-end');
		});
	});

	positionerConformanceTests({
		render,
		viewport: true,
		outsidePressCloses: true,
		createComponent: svelte`
			<script lang="ts">let { root, trigger, positioner, popup, viewport } = $props();</script>
			<Menu.Root {...root}>
				<Menu.Trigger {...trigger} render="div" nativeButton={false}>Trigger</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner {...positioner}>
						<Menu.Popup {...popup}>
							{#if viewport}<Menu.Viewport>Popup</Menu.Viewport>{:else}Popup{/if}
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		`,
	});
});
