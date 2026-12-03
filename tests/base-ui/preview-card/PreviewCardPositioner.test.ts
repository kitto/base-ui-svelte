// Ported from mui/base-ui packages/react/src/preview-card/positioner/PreviewCardPositioner.test.tsx @ v1.9.0
import { afterEach, expect, vi, describe, it } from 'vitest';
import { PreviewCard } from '../../../src/index.js';
import {
	createRenderer,
	describeConformance,
	fireEvent,
	isJSDOM,
	positionerConformanceTests,
	screen,
	svelte,
	waitFor,
} from '../../utils/index.js';
import MultilinePreviewCard from './fixtures/MultilinePreviewCard.svelte';

// PORT: Base UI's local `Trigger` forwardRef (a PreviewCard.Trigger rendered as a div) is
// ./fixtures/DivTrigger.svelte. The multiline card the tests repeat inline is
// ./fixtures/MultilinePreviewCard.svelte.

type RectLike = {
	left: number;
	top: number;
	right: number;
	bottom: number;
	width: number;
	height: number;
};

// Svelte: DOM style objects are strings here.
const multilineWrapperStyle = 'width: 140px';
// These tests dispatch pointer coordinates directly. Exclude the real browser cursor so it cannot
// generate a competing hover event over a different inline line.
const multilineTriggerStyle = 'display: inline; line-height: 20px; pointer-events: none';

function expectWithin(actual: number, expected: number, tolerance = 2) {
	expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

function hoverAt(element: Element, clientX: number, clientY: number) {
	fireEvent.mouseEnter(element, { clientX, clientY });
	fireEvent.mouseMove(element, { clientX, clientY });
}

// These overrides are safe because each test renders fresh trigger elements before mocking them.
function mockClientRects(element: Element, rects: RectLike[]) {
	const left = Math.min(...rects.map((rect) => rect.left));
	const top = Math.min(...rects.map((rect) => rect.top));
	const right = Math.max(...rects.map((rect) => rect.right));
	const bottom = Math.max(...rects.map((rect) => rect.bottom));
	const boundingRect = DOMRect.fromRect({
		x: left,
		y: top,
		width: right - left,
		height: bottom - top,
	});

	Object.defineProperty(element, 'getClientRects', {
		configurable: true,
		value: () =>
			rects.map((rect) =>
				DOMRect.fromRect({
					x: rect.left,
					y: rect.top,
					width: rect.width,
					height: rect.height,
				}),
			),
	});

	Object.defineProperty(element, 'getBoundingClientRect', {
		configurable: true,
		value: () => boundingRect,
	});
}

describe('<PreviewCard.Positioner />', () => {
	const { render, clock } = createRenderer();

	describeConformance(PreviewCard.Positioner, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
			<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
			<PreviewCard.Root open>
				<PreviewCard.Portal><Part {...partProps} bind:ref /></PreviewCard.Portal>
			</PreviewCard.Root>
		`,
	}));

	it('throws a descriptive error when rendered outside <PreviewCard.Portal>', async () => {
		const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				render(svelte`
					<PreviewCard.Root open>
						<PreviewCard.Positioner />
					</PreviewCard.Root>
				`),
			).rejects.toThrow('Base UI: <PreviewCard.Portal> is missing.');
		} finally {
			errorSpy.mockRestore();
		}
	});

	positionerConformanceTests({
		render,
		viewport: true,
		outsidePressCloses: true,
		createComponent: svelte`
			<script lang="ts">
				import Trigger from './fixtures/DivTrigger.svelte';
				let { root, trigger, positioner, popup, viewport } = $props();
			</script>
			<PreviewCard.Root {...root}>
				<Trigger {...trigger}>Trigger</Trigger>
				<PreviewCard.Portal>
					<PreviewCard.Positioner {...positioner}>
						<PreviewCard.Popup {...popup}>
							{#if viewport}<PreviewCard.Viewport>Popup</PreviewCard.Viewport>{:else}Popup{/if}
						</PreviewCard.Popup>
					</PreviewCard.Positioner>
				</PreviewCard.Portal>
			</PreviewCard.Root>
		`,
	});

	describe.skipIf(isJSDOM)('multiline inline trigger', () => {
		afterEach(() => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			window.scrollTo(0, 0);
			document.documentElement.style.height = '';
			document.body.style.height = '';
			document.body.style.margin = '';
		});

		it('positions the popup relative to the hovered line of a multiline trigger', async () => {
			await render(MultilinePreviewCard, {
				props: { wrapperStyle: multilineWrapperStyle, triggerStyle: multilineTriggerStyle },
			});

			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			// Enter over the second line so opening on hover uses the correct inline rect.
			const secondLineRect = triggerRects[1];
			const secondLineCenterX = secondLineRect.left + secondLineRect.width / 2;
			const secondLineCenterY = secondLineRect.top + secondLineRect.height / 2;

			hoverAt(trigger, secondLineCenterX, secondLineCenterY);

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			// The positioner should be positioned relative to the second line,
			// not the first line or the bounding client rect.
			// y-coordinate should be close to the second line's bottom + sideOffset
			const expectedY = secondLineRect.bottom + 5;

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			// x-coordinate should also be relative to where we hovered on the second line
			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(secondLineRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(secondLineRect.right + 10);
		});

		describe('with delayed opening', () => {
			clock.withFakeTimers();

			it('uses the latest hovered line', async () => {
				await render(MultilinePreviewCard, {
					props: {
						wrapperStyle: multilineWrapperStyle,
						triggerStyle: multilineTriggerStyle,
						delay: 100,
					},
				});

				const trigger = screen.getByTestId('trigger');
				const triggerRects = trigger.getClientRects();

				expect(triggerRects.length).toBeGreaterThan(2);

				const firstLineRect = triggerRects[0];
				const secondLineRect = triggerRects[1];

				fireEvent.mouseEnter(trigger, {
					clientX: firstLineRect.left + firstLineRect.width / 2,
					clientY: firstLineRect.top + firstLineRect.height / 2,
				});
				fireEvent.mouseMove(trigger, {
					clientX: firstLineRect.left + firstLineRect.width / 2,
					clientY: firstLineRect.top + firstLineRect.height / 2,
				});
				fireEvent.mouseMove(trigger, {
					clientX: secondLineRect.left + secondLineRect.width / 2,
					clientY: secondLineRect.top + secondLineRect.height / 2,
				});

				expect(screen.queryByTestId('positioner')).toBe(null);

				await clock.tick(100);
				await clock.tick(16);

				const positioner = screen.getByTestId('positioner');
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect.bottom + 5);
			});
		});

		it('keeps the popup aligned after page scroll', async () => {
			document.documentElement.style.height = '4000px';
			document.body.style.height = '4000px';
			document.body.style.margin = '0';

			await render(
				svelte`
					<script lang="ts">
						import Multiline from './fixtures/MultilinePreviewCard.svelte';
						let { wrapperStyle, triggerStyle } = $props();
					</script>
					<div>
						<div style="height: 1200px"></div>
						<Multiline {wrapperStyle} {triggerStyle} />
						<div style="height: 1200px"></div>
					</div>
				`,
				{ props: { wrapperStyle: multilineWrapperStyle, triggerStyle: multilineTriggerStyle } },
			);

			window.scrollTo(0, 1000);

			await waitFor(() => {
				expect(window.scrollY).toBe(1000);
			});

			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(1);

			const secondLineRect = triggerRects[1];
			const secondLineCenterX = secondLineRect.left + secondLineRect.width / 2;
			const secondLineCenterY = secondLineRect.top + secondLineRect.height / 2;

			hoverAt(trigger, secondLineCenterX, secondLineCenterY);

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			const expectedY = secondLineRect.bottom + 5;

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(secondLineRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(secondLineRect.right + 10);
		});

		it('stays anchored to the opened line while already open', async () => {
			let positionUpdateCount = 0;
			await render(MultilinePreviewCard, {
				props: {
					wrapperStyle: multilineWrapperStyle,
					triggerStyle: multilineTriggerStyle,
					sideOffset: () => {
						positionUpdateCount += 1;
						return 5;
					},
				},
			});

			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const firstLineRect = triggerRects[0];
			const secondLineRect = triggerRects[1];

			hoverAt(
				trigger,
				firstLineRect.left + firstLineRect.width / 2,
				firstLineRect.top + firstLineRect.height / 2,
			);

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, firstLineRect.bottom + 5);
			});
			const positionUpdateCountBeforeReentry = positionUpdateCount;

			fireEvent.mouseLeave(trigger);
			hoverAt(
				trigger,
				secondLineRect.left + secondLineRect.width / 2,
				secondLineRect.top + secondLineRect.height / 2,
			);

			window.dispatchEvent(new Event('resize'));
			await waitFor(() => {
				expect(positionUpdateCount).toBeGreaterThan(positionUpdateCountBeforeReentry);
			});

			expectWithin(positioner.getBoundingClientRect().y, firstLineRect.bottom + 5);
		});

		it('re-anchors to a newly entered line while reopening during close transition', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			const style = `
				@keyframes preview-card-inline-reentry-close-transition {
					from { opacity: 1; }
					to { opacity: 0.01; }
				}
				[data-testid="popup"][data-ending-style] {
					animation: preview-card-inline-reentry-close-transition 1000ms linear forwards;
				}
			`;

			await render(
				svelte`
					<script lang="ts">
						import Multiline from './fixtures/MultilinePreviewCard.svelte';
						let { style, wrapperStyle, triggerStyle } = $props();
					</script>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html '<style>' + style + '</style>'}
					<Multiline {wrapperStyle} {triggerStyle} closeDelay={0} />
				`,
				{
					props: {
						style,
						wrapperStyle: multilineWrapperStyle,
						triggerStyle: multilineTriggerStyle,
					},
				},
			);

			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const firstLineRect = triggerRects[0];
			const secondLineRect = triggerRects[1];

			hoverAt(
				trigger,
				firstLineRect.left + firstLineRect.width / 2,
				firstLineRect.top + firstLineRect.height / 2,
			);

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, firstLineRect.bottom + 5);
			});

			fireEvent.mouseLeave(trigger);
			await waitFor(() => {
				expect(screen.getByTestId('popup')).toHaveAttribute('data-ending-style');
			});

			fireEvent.mouseMove(trigger, {
				clientX: secondLineRect.left + secondLineRect.width / 2,
				clientY: secondLineRect.top + secondLineRect.height / 2,
			});
			fireEvent.mouseEnter(trigger, {
				clientX: secondLineRect.left + secondLineRect.width / 2,
				clientY: secondLineRect.top + secondLineRect.height / 2,
			});

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect.bottom + 5);
			});
		});

		it('positions the popup relative to the side-aligned rect when open is controlled', async () => {
			const sideOffset = 5;
			const inlinePopupHeight = 40;

			await render(MultilinePreviewCard, {
				props: {
					wrapperStyle: multilineWrapperStyle,
					triggerStyle: multilineTriggerStyle,
					open: true,
					sideOffset,
					popupHeight: inlinePopupHeight,
				},
			});

			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(1);

			const targetRect = triggerRects[triggerRects.length - 1];
			const expectedY = targetRect.bottom + sideOffset;
			const positioner = screen.getByTestId('positioner');

			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(targetRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(targetRect.right + 10);
		});

		it('clears hovered-line coords after close before controlled reopen of the same trigger', async () => {
			const sideOffset = 5;

			await render(
				svelte`
					<script lang="ts">
						let { wrapperStyle, triggerStyle, sideOffset } = $props();
						let open = $state(false);
						let triggerId = $state<string | null>(null);
					</script>
					<div style={wrapperStyle}>
						<PreviewCard.Root
							{open}
							{triggerId}
							onOpenChange={(nextOpen, eventDetails) => {
								open = nextOpen;
								triggerId = eventDetails.trigger?.id ?? null;
							}}
						>
							<PreviewCard.Trigger delay={0} data-testid="trigger" id="trigger" style={triggerStyle}>
								This is a long text that will wrap across multiple lines in the trigger element
							</PreviewCard.Trigger>
							<PreviewCard.Portal keepMounted>
								<PreviewCard.Positioner data-testid="positioner" side="bottom" {sideOffset}>
									<PreviewCard.Popup style={{ width: 80, height: 40 }}>Preview Content</PreviewCard.Popup>
								</PreviewCard.Positioner>
							</PreviewCard.Portal>
						</PreviewCard.Root>

						<button
							type="button"
							onclick={() => {
								triggerId = 'trigger';
								open = true;
							}}
						>
							Open
						</button>
						<button type="button" onclick={() => (open = false)}>Close</button>
					</div>
				`,
				{
					props: {
						wrapperStyle: multilineWrapperStyle,
						triggerStyle: multilineTriggerStyle,
						sideOffset,
					},
				},
			);
			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const secondLineRect = triggerRects[1];
			hoverAt(
				trigger,
				secondLineRect.left + secondLineRect.width / 2,
				secondLineRect.top + secondLineRect.height / 2,
			);

			const positioner = screen.getByTestId('positioner');
			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, secondLineRect.bottom + sideOffset);
			});

			fireEvent.click(screen.getByRole('button', { name: 'Close' }));
			await waitFor(() => {
				expect(positioner).toHaveAttribute('hidden');
			});

			fireEvent.click(screen.getByRole('button', { name: 'Open' }));

			const targetRect = triggerRects[triggerRects.length - 1];
			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, targetRect.bottom + sideOffset);
			});
		});

		it('ignores stale hovered coords when a controlled trigger switch reuses the popup', async () => {
			await render(svelte`
				<script lang="ts">
					let open = $state(false);
					let triggerId = $state<string | null>(null);
				</script>
				<div>
					<PreviewCard.Root
						{open}
						{triggerId}
						onOpenChange={(nextOpen, eventDetails) => {
							open = nextOpen;
							triggerId = eventDetails.trigger?.id ?? null;
						}}
					>
						<PreviewCard.Trigger
							href="#"
							id="trigger-1"
							data-testid="trigger-1"
							delay={0}
							style="display: inline; pointer-events: none"
						>
							Trigger 1
						</PreviewCard.Trigger>
						<PreviewCard.Trigger
							href="#"
							id="trigger-2"
							data-testid="trigger-2"
							delay={0}
							style="display: inline; pointer-events: none"
						>
							Trigger 2
						</PreviewCard.Trigger>
						<PreviewCard.Portal>
							<PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
								<PreviewCard.Popup style={{ width: 80, height: 40 }}>Preview Content</PreviewCard.Popup>
							</PreviewCard.Positioner>
						</PreviewCard.Portal>
					</PreviewCard.Root>

					<button
						type="button"
						onclick={() => {
							open = true;
							triggerId = 'trigger-2';
						}}
					>
						Switch
					</button>
				</div>
			`);
			const trigger1 = screen.getByTestId('trigger-1');
			const trigger2 = screen.getByTestId('trigger-2');

			mockClientRects(trigger1, [
				{ left: 180, top: 0, right: 220, bottom: 10, width: 40, height: 10 },
				{ left: 100, top: 20, right: 160, bottom: 30, width: 60, height: 10 },
			]);
			mockClientRects(trigger2, [
				{ left: 180, top: 100, right: 220, bottom: 110, width: 40, height: 10 },
				{ left: 100, top: 120, right: 160, bottom: 130, width: 60, height: 10 },
			]);

			hoverAt(trigger1, 200, 5);

			await waitFor(() => {
				expect(screen.getByTestId('positioner')).toBeVisible();
			});

			fireEvent.click(screen.getByRole('button', { name: 'Switch' }));

			const positioner = screen.getByTestId('positioner');

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, 135);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(90);
			expect(positionerX).toBeLessThanOrEqual(170);
		});

		it('uses the hovered line with a custom anchor in a clipped keepMounted portal', async () => {
			document.body.style.margin = '0';

			await render(svelte`
				<script lang="ts">
					const triggerRef: { current: HTMLElement | null } = { current: null };
					let portalContainer = $state<HTMLDivElement | null>(null);
				</script>
				<div>
					<div bind:this={portalContainer} data-testid="portal-container"></div>
					<PreviewCard.Root>
						<PreviewCard.Trigger
							{@attach (node) => {
								triggerRef.current = node;
								return () => (triggerRef.current = null);
							}}
							href="#"
							delay={0}
							data-testid="trigger"
							style="pointer-events: none"
						>
							Trigger
						</PreviewCard.Trigger>
						<PreviewCard.Portal keepMounted container={portalContainer}>
							<PreviewCard.Positioner
								anchor={triggerRef}
								collisionBoundary={{ x: 0, y: 0, width: 300, height: 120 }}
								collisionPadding={0}
								data-testid="positioner"
								side="bottom"
								sideOffset={5}
							>
								<PreviewCard.Popup style={{ width: 80, height: 40 }}>Preview Content</PreviewCard.Popup>
							</PreviewCard.Positioner>
						</PreviewCard.Portal>
					</PreviewCard.Root>
				</div>
			`);
			const portalContainer = screen.getByTestId('portal-container');
			const trigger = screen.getByTestId('trigger');
			const positioner = screen.getByTestId('positioner');

			mockClientRects(trigger, [
				{ left: 180, top: 80, right: 220, bottom: 90, width: 40, height: 10 },
				{ left: 0, top: 100, right: 60, bottom: 110, width: 60, height: 10 },
			]);

			hoverAt(trigger, 30, 105);

			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			expect(portalContainer).toContainElement(positioner);

			await waitFor(() => {
				expect(positioner).toHaveAttribute('data-side', 'top');
			});

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, 55);
			});
		});

		it('positions the popup relative to the side-aligned rect when opened via focus', async () => {
			const sideOffset = 5;
			const inlinePopupHeight = 40;
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { triggerStyle, sideOffset, inlinePopupHeight } = $props();
					</script>
					<div style="margin-top: 100px">
						<PreviewCard.Root>
							<PreviewCard.Trigger delay={0} data-testid="trigger" tabindex={0} style={triggerStyle}>
								This is a long text that will wrap across multiple lines in the trigger element
							</PreviewCard.Trigger>
							<PreviewCard.Portal>
								<PreviewCard.Positioner data-testid="positioner" side="top" {sideOffset}>
									<PreviewCard.Popup style={{ width: 80, height: inlinePopupHeight }}>
										Preview Content
									</PreviewCard.Popup>
								</PreviewCard.Positioner>
							</PreviewCard.Portal>
						</PreviewCard.Root>
					</div>
				`,
				{ props: { triggerStyle: multilineTriggerStyle, sideOffset, inlinePopupHeight } },
			);

			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(1);

			const targetRect = triggerRects[0];
			const expectedY = targetRect.top - inlinePopupHeight - sideOffset;

			await user.tab();

			const positioner = screen.getByTestId('positioner');

			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});

			const { x: positionerX } = positioner.getBoundingClientRect();
			expect(positionerX).toBeGreaterThanOrEqual(targetRect.left - 10);
			expect(positionerX).toBeLessThanOrEqual(targetRect.right + 10);
		});

		it('clears hovered-line coords when opened via focus', async () => {
			const sideOffset = 5;
			const inlinePopupHeight = 40;

			const { user } = await render(
				svelte`
					<script lang="ts">
						let { wrapperStyle, triggerStyle, sideOffset, inlinePopupHeight } = $props();
						let open = $state(false);
						let triggerId = $state<string | null>(null);
					</script>
					<div style="{wrapperStyle}; margin-top: 100px">
						<PreviewCard.Root
							{open}
							{triggerId}
							onOpenChange={(nextOpen, eventDetails) => {
								if (eventDetails.reason === 'trigger-focus') {
									open = nextOpen;
									triggerId = eventDetails.trigger?.id ?? null;
								}
							}}
						>
							<PreviewCard.Trigger
								delay={0}
								data-testid="trigger"
								id="trigger"
								tabindex={0}
								style={triggerStyle}
							>
								This is a long text that will wrap across multiple lines in the trigger element
							</PreviewCard.Trigger>
							<PreviewCard.Portal keepMounted>
								<PreviewCard.Positioner data-testid="positioner" side="top" {sideOffset}>
									<PreviewCard.Popup style={{ width: 80, height: inlinePopupHeight }}>
										Preview Content
									</PreviewCard.Popup>
								</PreviewCard.Positioner>
							</PreviewCard.Portal>
						</PreviewCard.Root>
					</div>
				`,
				{
					props: {
						wrapperStyle: multilineWrapperStyle,
						triggerStyle: multilineTriggerStyle,
						sideOffset,
						inlinePopupHeight,
					},
				},
			);
			const trigger = screen.getByTestId('trigger');
			const triggerRects = trigger.getClientRects();

			expect(triggerRects.length).toBeGreaterThan(2);

			const secondLineRect = triggerRects[1];
			hoverAt(
				trigger,
				secondLineRect.left + secondLineRect.width / 2,
				secondLineRect.top + secondLineRect.height / 2,
			);

			const targetRect = triggerRects[0];
			const expectedY = targetRect.top - inlinePopupHeight - sideOffset;

			await user.tab();

			const positioner = screen.getByTestId('positioner');

			await waitFor(() => {
				expect(positioner).toBeVisible();
			});

			await waitFor(() => {
				expectWithin(positioner.getBoundingClientRect().y, expectedY);
			});
		});
	});
});
