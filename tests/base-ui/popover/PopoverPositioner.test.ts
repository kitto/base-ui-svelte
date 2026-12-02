// Ported from mui/base-ui packages/react/src/popover/positioner/PopoverPositioner.test.tsx @ v1.9.0
import { expect, vi, describe, it } from 'vitest';
import { Popover } from '../../../src/index.js';
import {
	act,
	createRenderer,
	describeConformance,
	isJSDOM,
	positionerConformanceTests,
	screen,
	svelte,
	waitFor,
	waitSingleFrame,
} from '../../utils/index.js';

// PORT: Base UI's local `Trigger` forwardRef (a Popover.Trigger rendered as a div) is
// ./fixtures/DivTrigger.svelte.

describe('<Popover.Positioner />', () => {
	const { render } = createRenderer();

	describeConformance(Popover.Positioner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<Popover.Root open>
				<Popover.Trigger>Trigger</Popover.Trigger>
				<Popover.Portal><Part {...partProps} bind:ref /></Popover.Portal>
			</Popover.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <Popover.Portal>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<Popover.Root open>
						<Popover.Positioner />
					</Popover.Root>
				`),
			).rejects.toThrow('Base UI: <Popover.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});

	const popupWidth = 52;
	const popupHeight = 24;
	const anchorWidth = 72;
	const anchorHeight = 36;
	const triggerStyle = { width: anchorWidth, height: anchorHeight };
	const popupStyle = { width: popupWidth, height: popupHeight };

	positionerConformanceTests({
		render,
		viewport: true,
		createComponent: svelte`
			<script lang="ts">
				import Trigger from './fixtures/DivTrigger.svelte';
				let { root, trigger, positioner, popup, viewport } = $props();
			</script>
			<Popover.Root {...root}>
				<Trigger {...trigger}>Trigger</Trigger>
				<Popover.Portal>
					<Popover.Positioner {...positioner}>
						<Popover.Popup {...popup}>
							{#if viewport}<Popover.Viewport>Popup</Popover.Viewport>{:else}Popup{/if}
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		`,
	});

	it.skipIf(isJSDOM)('remains anchored if keepMounted=false', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">
					import Trigger from './fixtures/DivTrigger.svelte';
					let { top } = $props();
				</script>
				<Popover.Root open>
					<Trigger style={{ width: 100, height: 100, position: 'relative', top }}>Trigger</Trigger>
					<Popover.Portal>
						<Popover.Positioner data-testid="positioner">
							<Popover.Popup style={{ width: 100, height: 100 }}>Popup</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`,
			{ props: { top: 0 } },
		);
		const positioner = screen.getByTestId('positioner');

		const initial = { x: 5, y: 100 };
		const final = { x: 5, y: 200 };

		expect(positioner.getBoundingClientRect()).toMatchObject(initial);

		await setProps({ top: 100 });

		await waitFor(() => {
			expect(positioner.getBoundingClientRect()).not.toMatchObject(initial);
		});

		expect(positioner.getBoundingClientRect()).toMatchObject(final);
	});

	it.skipIf(isJSDOM)('remains anchored if keepMounted=true', async () => {
		const { setProps } = await render(
			svelte`
				<script lang="ts">
					import Trigger from './fixtures/DivTrigger.svelte';
					let { top } = $props();
				</script>
				<Popover.Root open>
					<Trigger style={{ width: 100, height: 100, position: 'relative', top }}>Trigger</Trigger>
					<Popover.Portal keepMounted>
						<Popover.Positioner data-testid="positioner">
							<Popover.Popup style={{ width: 100, height: 100 }}>Popup</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`,
			{ props: { top: 0 } },
		);
		const positioner = screen.getByTestId('positioner');

		const initial = { x: 5, y: 100 };
		const final = { x: 5, y: 200 };

		expect(positioner.getBoundingClientRect()).toMatchObject(initial);

		await setProps({ top: 100 });

		await waitFor(() => {
			expect(positioner.getBoundingClientRect()).not.toMatchObject(initial);
		});

		expect(positioner.getBoundingClientRect()).toMatchObject(final);
	});

	it.skipIf(isJSDOM)('does not follow the anchor when its ancestor scrolls', async () => {
		await render(
			svelte`
					<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
					<div data-testid="scroller" style="height: 72px; overflow: auto">
						<div style="height: 200px">
							<Popover.Root open>
								<Trigger data-testid="trigger" style={triggerStyle}>
									Trigger
								</Trigger>
								<Popover.Portal>
									<Popover.Positioner data-testid="positioner" disableAnchorTracking>
										<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
						</div>
					</div>
			`,
			{ props: { triggerStyle, popupStyle } },
		);

		const scroller = screen.getByTestId('scroller');
		const trigger = screen.getByTestId('trigger');
		const positioner = screen.getByTestId('positioner');
		const initialTriggerY = trigger.getBoundingClientRect().y;
		const initialPositionerY = positioner.getBoundingClientRect().y;

		await act(async () => {
			scroller.scrollTop = 20;
			await waitSingleFrame();
			await waitSingleFrame();
		});

		expect(trigger.getBoundingClientRect().y).toBe(initialTriggerY - 20);
		expect(positioner.getBoundingClientRect().y).toBe(initialPositionerY);
	});

	it.skipIf(isJSDOM)('observes a custom anchor for keepMounted auto-updates', async () => {
		const originalResizeObserver = window.ResizeObserver;
		const observedElements: Element[] = [];

		class TestResizeObserver {
			observe(element: Element) {
				observedElements.push(element);
			}

			unobserve() {}

			disconnect() {}
		}

		window.ResizeObserver = TestResizeObserver as unknown as typeof ResizeObserver;

		try {
			await render(svelte`
				<script lang="ts">
					import Trigger from './fixtures/DivTrigger.svelte';
					let anchor = $state<HTMLElement | null>(null);
				</script>
				<Popover.Root open>
					<Trigger data-testid="trigger" style={{ width: 100, height: 100 }}>Trigger</Trigger>
					<div
						bind:this={anchor}
						data-testid="custom-anchor"
						style="width: 50px; height: 50px; position: relative"
					>
						Anchor
					</div>
					<Popover.Portal keepMounted>
						<Popover.Positioner data-testid="positioner" {anchor}>
							<Popover.Popup style={{ width: 100, height: 100 }}>Popup</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`);
			const anchor = screen.getByTestId('custom-anchor');

			await waitFor(() => {
				expect(observedElements).toContain(anchor);
			});
		} finally {
			window.ResizeObserver = originalResizeObserver;
		}
	});

	it.skipIf(isJSDOM)(
		'remains anchored to the trigger when closing from a tooltip trigger close',
		async () => {
			const testPopover = Popover.createHandle();

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { handle } = $props();
						let open = $state(true);
					</script>
					<Popover.Trigger {handle} id="trigger-1" style={{ width: 100, height: 100 }}>
						Trigger
					</Popover.Trigger>
					<Popover.Root
						{handle}
						{open}
						triggerId="trigger-1"
						onOpenChange={(nextOpen, eventDetails) => {
							if (!nextOpen) {
								eventDetails.preventUnmountOnClose();
							}
							open = nextOpen;
						}}
					>
						<Popover.Portal>
							<Popover.Positioner data-testid="positioner">
								<Popover.Popup data-testid="popup" style={{ width: 160, height: 120 }}>
									<Popover.Close>
										{#snippet render({ children: _children, ...popoverCloseProps })}
											<Tooltip.Root>
												<Tooltip.Trigger {...popoverCloseProps}>Close</Tooltip.Trigger>
												<Tooltip.Portal>
													<Tooltip.Positioner>
														<Tooltip.Popup>Tooltip</Tooltip.Popup>
													</Tooltip.Positioner>
												</Tooltip.Portal>
											</Tooltip.Root>
										{/snippet}
									</Popover.Close>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				`,
				{ props: { handle: testPopover } },
			);
			const positioner = screen.getByTestId('positioner');
			const initialRect = positioner.getBoundingClientRect();

			await user.click(screen.getByRole('button', { name: 'Close' }));
			await act(async () => {
				await waitSingleFrame();
				await waitSingleFrame();
			});

			await waitFor(() => {
				expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
			});

			const closingRect = positioner.getBoundingClientRect();
			expect(Math.abs(closingRect.x - initialRect.x)).toBeLessThanOrEqual(1);
			expect(Math.abs(closingRect.y - initialRect.y)).toBeLessThanOrEqual(1);
		},
	);

	describe.skipIf(isJSDOM)('transform origin', () => {
		function getTransformOrigin() {
			return screen.getByTestId('positioner').style.getPropertyValue('--transform-origin');
		}

		it('points to the anchor center for center alignment', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner">
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe(`${popupWidth / 2}px 0px`);
		});

		it('points to the popup start edge for start alignment', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start">
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('0% 0px');
		});

		it('points to the popup logical start edge for start alignment in RTL', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<div dir="rtl">
							<DirectionProvider direction="rtl">
								<Popover.Root open>
									<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
									<Popover.Portal>
										<Popover.Positioner data-testid="positioner" align="start" dir="rtl">
											<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
										</Popover.Positioner>
									</Popover.Portal>
								</Popover.Root>
							</DirectionProvider>
						</div>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('100% 0px');
		});

		it('uses the floating element direction for RTL alignment', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" dir="rtl">
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('100% 0px');
		});

		it('points to the popup end edge for end alignment', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="end">
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('100% 0px');
		});

		it('points to the popup logical end edge for end alignment in RTL', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<div dir="rtl">
							<DirectionProvider direction="rtl">
								<Popover.Root open>
									<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
									<Popover.Portal>
										<Popover.Positioner data-testid="positioner" align="end" dir="rtl">
											<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
										</Popover.Positioner>
									</Popover.Portal>
								</Popover.Root>
							</DirectionProvider>
						</div>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('0% 0px');
		});

		it('places the side coordinate first for horizontal sides', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" side="right" align="start">
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('0px 0%');
		});

		it('points to the popup end edge for horizontal end alignment', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', left: 200, top: 50 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" side="left" align="end" sideOffset={7}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('calc(100% + 7px) 100%');
		});

		it('accounts for sideOffset', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" sideOffset={7}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('0% -7px');
		});

		it('accounts for sideOffset on top side', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', left: 50, top: 200 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" side="top" sideOffset={7}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			expect(getTransformOrigin()).toBe('0% calc(100% + 7px)');
		});

		it('keeps the popup start edge as the origin with alignOffset', async () => {
			const alignOffset = 7;
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, alignOffset, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" {alignOffset}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, alignOffset, popupStyle } },
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');
			const anchorRect = trigger.getBoundingClientRect();
			const positionerRect = positioner.getBoundingClientRect();

			expect(positionerRect.left - anchorRect.left).toBe(alignOffset);
			expect(getTransformOrigin()).toBe('0% 0px');
		});

		it('does not let the virtual arrow displace the popup on a narrow anchor', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ width: 2, height: 20, position: 'fixed', left: 50, top: 50 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" arrowPadding={20}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { popupStyle } },
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');

			// The arrow padding must not move a popup that has no arrow to keep off its corners.
			expect(positioner.getBoundingClientRect().left).toBe(trigger.getBoundingClientRect().left);
			expect(getTransformOrigin()).toBe('0% 0px');
		});

		it('points to the flipped edge when the alignment flips', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', top: 50, right: 4 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" collisionAvoidance={{ align: 'flip' }}>
									<Popover.Popup style={{ ...popupStyle, width: 240 }}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			const positioner = screen.getByTestId('positioner');

			expect(positioner.getAttribute('data-align')).toBe('end');
			expect(getTransformOrigin()).toBe('100% 0px');
		});

		it('keeps the popup start edge as the origin for a 1px cross-axis shift', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, triggerLeft, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{
									...triggerStyle,
									position: 'fixed',
									left: triggerLeft,
									top: 50,
								}}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" collisionAvoidance={{ align: 'shift' }} collisionPadding={0}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{
					props: { triggerStyle, triggerLeft: `calc(100vw - ${popupWidth - 1}px)`, popupStyle },
				},
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');
			const anchorRect = trigger.getBoundingClientRect();
			const positionerRect = positioner.getBoundingClientRect();

			expect(Math.round(positionerRect.left - anchorRect.left)).toBe(-1);
			expect(getTransformOrigin()).toBe('0% 0px');
		});

		it('points to the anchor center when start alignment is shifted on the cross axis', async () => {
			const shiftedPopupWidth = 240;
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle, shiftedPopupWidth } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', top: 50, right: 10 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start" collisionAvoidance={{ align: 'shift' }}>
									<Popover.Popup style={{ ...popupStyle, width: shiftedPopupWidth }}>
										Popup
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle, shiftedPopupWidth } },
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');
			const anchorRect = trigger.getBoundingClientRect();
			const positionerRect = positioner.getBoundingClientRect();

			expect(positionerRect.left).toBeLessThan(anchorRect.left);
			expect(getTransformOrigin()).toBe(
				`${anchorRect.x + anchorWidth / 2 - positionerRect.x}px 0px`,
			);
		});

		it('points to the anchor center when end alignment is shifted on the cross axis', async () => {
			const shiftedPopupWidth = 240;
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle, shiftedPopupWidth } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', left: 10, top: 50 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="end" collisionAvoidance={{ align: 'shift' }}>
									<Popover.Popup style={{ ...popupStyle, width: shiftedPopupWidth }}>
										Popup
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle, shiftedPopupWidth } },
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');
			const anchorRect = trigger.getBoundingClientRect();
			const positionerRect = positioner.getBoundingClientRect();

			expect(positionerRect.right).toBeGreaterThan(anchorRect.right);
			expect(getTransformOrigin()).toBe(
				`${anchorRect.x + anchorWidth / 2 - positionerRect.x}px 0px`,
			);
		});

		it('points to the anchor center when horizontal alignment is shifted on the cross axis', async () => {
			const shiftedPopupHeight = 120;
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle, shiftedPopupHeight } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', left: 50, bottom: 10 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" side="right" align="start" collisionAvoidance={{ align: 'shift' }}>
									<Popover.Popup style={{ ...popupStyle, height: shiftedPopupHeight }}>
										Popup
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle, shiftedPopupHeight } },
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');
			const anchorRect = trigger.getBoundingClientRect();
			const positionerRect = positioner.getBoundingClientRect();

			expect(positionerRect.top).toBeLessThan(anchorRect.top);
			expect(getTransformOrigin()).toBe(
				`0px ${anchorRect.y + anchorHeight / 2 - positionerRect.y}px`,
			);
		});

		it('points to the arrow when present regardless of alignment', async () => {
			const arrowSize = 10;
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle, arrowSize } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, margin: 50 }}>Trigger</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" align="start">
									<Popover.Popup style={popupStyle}>
										<Popover.Arrow style={{ width: arrowSize, height: arrowSize }} />
										Popup
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle, arrowSize } },
			);

			// With start alignment the anchor's center sits half an anchor width into the popup.
			expect(getTransformOrigin()).toBe(`${anchorWidth / 2}px 0px`);
		});

		it('points to the anchor center when the popup is shifted to overlap the anchor', async () => {
			await render(
				svelte`
						<script lang="ts">import Trigger from './fixtures/DivTrigger.svelte'; let { triggerStyle, popupStyle } = $props();</script>
						<Popover.Root open>
							<Trigger style={{ ...triggerStyle, position: 'fixed', left: 50, bottom: 10 }}>
								Trigger
							</Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="positioner" collisionAvoidance={{ side: 'shift' }}>
									<Popover.Popup style={popupStyle}>Popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
				`,
				{ props: { triggerStyle, popupStyle } },
			);

			const trigger = screen.getByText('Trigger');
			const positioner = screen.getByTestId('positioner');
			const anchorRect = trigger.getBoundingClientRect();
			const positionerRect = positioner.getBoundingClientRect();

			expect(positionerRect.top).toBeLessThan(anchorRect.bottom);
			expect(getTransformOrigin()).toBe(
				`${popupWidth / 2}px ${anchorRect.y + anchorHeight / 2 - positionerRect.y}px`,
			);
		});
	});
});
