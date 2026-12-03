// Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.test.tsx @ v1.9.0
//
// Fixtures (ContainedTriggerDialog and friends) live in ./fixtures. Their prop bags take
// `children` as a string or a snippet, declared in the inline component that renders them.
import { flushSync } from 'svelte';
import { expect, vi, describe, beforeEach, it, afterEach } from 'vitest';
import { Dialog } from '../../../src/index.js';
import type { DialogRootActions } from '../../../src/dialog/index.js';
import { platform } from '../../../src/base/utils/platform/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';
import {
	act,
	createRenderer,
	dialogRootSharedTests,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	popupConformanceTests,
	screen,
	svelte,
	wait,
	waitFor,
} from '../../utils/index.js';
import ContainedTriggerDialog from './fixtures/ContainedTriggerDialog.svelte';
import DetachedTriggerDialog from './fixtures/DetachedTriggerDialog.svelte';
import MultipleDetachedTriggersDialog from './fixtures/MultipleDetachedTriggersDialog.svelte';

describe('<Dialog.Root />', () => {
	const { render } = createRenderer();

	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	popupConformanceTests({
		createComponent: svelte`
			<script lang="ts">let { root, trigger, portal, popup } = $props();</script>
			<Dialog.Root {...root}>
				<Dialog.Trigger {...trigger}>Open dialog</Dialog.Trigger>
				<Dialog.Portal {...portal}>
					<Dialog.Popup {...popup}>Dialog</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		`,
		render,
		triggerMouseAction: 'click',
		expectedPopupRole: 'dialog',
	});

	it.skipIf(isJSDOM || !platform.engine.blink)(
		'ignores a native click whose pointerdown opened the dialog',
		async () => {
			const { cdp } = await import('vitest/browser');
			const openChangeSpy = vi.fn();
			const documentClicks: MouseEvent[] = [];

			await render(
				svelte`
					<script lang="ts">
						let { openChangeSpy } = $props();
						let open = $state(false);
					</script>
					<button type="button" onpointerdown={() => (open = true)}>Open</button>
					<Dialog.Root
						{open}
						onOpenChange={(nextOpen, eventDetails) => {
							openChangeSpy(nextOpen, eventDetails.reason);
							open = nextOpen;
						}}
					>
						<Dialog.Portal>
							<Dialog.Backdrop data-testid="backdrop" style={{ position: 'fixed', inset: 0 }} />
							<Dialog.Popup data-testid="popup">Dialog</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				`,
				{ props: { openChangeSpy } },
			);

			const openButton = screen.getByRole('button', { name: 'Open' });
			const frame = window.frameElement as HTMLIFrameElement | null;
			const frameRect = frame?.getBoundingClientRect();
			const buttonRect = openButton.getBoundingClientRect();
			const buttonCenter = {
				x:
					(frameRect?.left ?? 0) +
					(frame?.clientLeft ?? 0) +
					buttonRect.left +
					buttonRect.width / 2,
				y: (frameRect?.top ?? 0) + (frame?.clientTop ?? 0) + buttonRect.top + buttonRect.height / 2,
			};
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const session = cdp() as any;

			function recordClick(event: MouseEvent) {
				documentClicks.push(event);
			}

			document.addEventListener('click', recordClick, true);

			try {
				await act(async () => {
					await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...buttonCenter });
					await session.send('Input.dispatchMouseEvent', {
						type: 'mousePressed',
						...buttonCenter,
						button: 'left',
						buttons: 1,
						clickCount: 1,
					});
				});

				await waitFor(() => {
					expect(screen.queryByTestId('popup')).not.toBe(null);
				});

				await act(async () => {
					await session.send('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						...buttonCenter,
						button: 'left',
						buttons: 0,
						clickCount: 1,
					});
				});

				// The browser synthesizes the gesture's click asynchronously after
				// the release; wait for it instead of sleeping a fixed amount.
				await waitFor(() => {
					expect(documentClicks.some((event) => event.isTrusted)).toBe(true);
				});

				const trustedClick = documentClicks.find((event) => event.isTrusted);
				expect(trustedClick?.target).not.toBe(openButton);
				// The click must land outside the popup subtree so it is evaluated as
				// an outside press; a click inside the popup would be ignored for a
				// different reason and stop covering the press-observed guard.
				expect(screen.getByTestId('popup').contains(trustedClick?.target as Node)).toBe(false);
				expect(screen.queryByTestId('popup')).not.toBe(null);
				expect(openChangeSpy).not.toHaveBeenCalledWith(false, REASONS.outsidePress);

				// The guard must only suppress the gesture that opened the dialog. A
				// fresh press observed while open still dismisses.
				await act(async () => {
					await session.send('Input.dispatchMouseEvent', {
						type: 'mousePressed',
						...buttonCenter,
						button: 'left',
						buttons: 1,
						clickCount: 1,
					});
					await session.send('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						...buttonCenter,
						button: 'left',
						buttons: 0,
						clickCount: 1,
					});
				});

				await waitFor(() => {
					expect(screen.queryByTestId('popup')).toBe(null);
				});
				expect(openChangeSpy).toHaveBeenCalledWith(false, REASONS.outsidePress);
			} finally {
				document.removeEventListener('click', recordClick, true);
			}
		},
	);

	dialogRootSharedTests({ parts: Dialog, popupRole: 'dialog', render });

	// DIVERGENCE: React distinguishes layout effects from passive effects; Svelte has no passive
	// effect phase to order against, so there is nothing for this test to observe.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('reports nested drawer counts before passive effects', () => {});

	it('keeps trigger ownership when another trigger mounts while open', async () => {
		const { user } = await render(svelte`
			<script lang="ts">let showSecondTrigger = $state(false);</script>
			<Dialog.Root modal={false}>
				<Dialog.Trigger id="trigger-1">Trigger 1</Dialog.Trigger>
				{#if showSecondTrigger}<Dialog.Trigger id="trigger-2">Trigger 2</Dialog.Trigger>{/if}
				<Dialog.Portal>
					<Dialog.Popup>
						<button onclick={() => (showSecondTrigger = true)}>Mount trigger 2</button>
					</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		`);
		const trigger1 = screen.getByRole('button', { name: 'Trigger 1' });

		await user.click(trigger1);

		const popup = await screen.findByRole('dialog');
		const trigger1Controls = trigger1.getAttribute('aria-controls');

		expect(trigger1Controls).toBe(popup.getAttribute('id'));

		await user.click(screen.getByRole('button', { name: 'Mount trigger 2' }));

		const trigger2 = screen.getByRole('button', { name: 'Trigger 2' });
		expect(trigger1).toHaveAttribute('aria-expanded', 'true');
		expect(trigger1.getAttribute('aria-controls')).toBe(trigger1Controls);
		expect(trigger2).toHaveAttribute('aria-expanded', 'false');
		expect(trigger2).not.toHaveAttribute('aria-controls');
	});

	describe.for([
		{ name: 'contained triggers', Component: ContainedTriggerDialog },
		{ name: 'detached triggers', Component: DetachedTriggerDialog },
		{ name: 'multiple detached triggers', Component: MultipleDetachedTriggersDialog },
	])('when using $name', ({ Component: TestDialog }) => {
		it('rewires dismiss interactions after closing and reopening', async () => {
			const { user } = await render(TestDialog, { props: { rootProps: { modal: false } } });

			const trigger = screen.getByTestId('trigger');

			await user.click(trigger);
			await waitFor(() => {
				expect(screen.queryByRole('dialog')).not.toBe(null);
			});

			await user.keyboard('[Escape]');
			await waitFor(() => {
				expect(screen.queryByRole('dialog')).toBe(null);
			});

			await user.click(trigger);
			await waitFor(() => {
				expect(screen.queryByRole('dialog')).not.toBe(null);
			});

			fireEvent.click(document.body);
			await waitFor(() => {
				expect(screen.queryByRole('dialog')).toBe(null);
			});
		});

		it('ARIA attributes', async () => {
			await render(
				svelte`
					<script lang="ts">let { TestDialog } = $props();</script>
					{#snippet children()}
						<Dialog.Title>title text</Dialog.Title>
						<Dialog.Description>description text</Dialog.Description>
					{/snippet}
					<TestDialog rootProps={{ modal: false, open: true }} popupProps={{ children }} includeBackdrop />
				`,
				{ props: { TestDialog } },
			);

			const popup = screen.queryByRole('dialog');
			expect(popup).not.toBe(null);

			expect(screen.getByText('title text').getAttribute('id')).toBe(
				popup?.getAttribute('aria-labelledby'),
			);
			expect(screen.getByText('description text').getAttribute('id')).toBe(
				popup?.getAttribute('aria-describedby'),
			);
		});

		it('keeps accessible names and descriptions in sync when label parts change', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { TestDialog } = $props();
						let phase = $state(0);
					</script>
					{#snippet children()}
						{#if phase < 2}
							{#key phase}<Dialog.Title>Title {phase + 1}</Dialog.Title>{/key}
						{/if}
						{#if phase < 2}
							{#key phase}<Dialog.Description>Description {phase + 1}</Dialog.Description>{/key}
						{/if}
						<button onclick={() => (phase += 1)}>Change labels</button>
					{/snippet}
					<TestDialog rootProps={{ modal: false, open: true }} popupProps={{ children }} />
				`,
				{ props: { TestDialog } },
			);

			const popup = screen.getByRole('dialog');
			const firstTitleId = screen.getByText('Title 1').getAttribute('id');
			const firstDescriptionId = screen.getByText('Description 1').getAttribute('id');

			expect(popup.getAttribute('aria-labelledby')).toBe(firstTitleId);
			expect(popup.getAttribute('aria-describedby')).toBe(firstDescriptionId);

			await user.click(screen.getByRole('button', { name: 'Change labels' }));

			const secondTitleId = screen.getByText('Title 2').getAttribute('id');
			const secondDescriptionId = screen.getByText('Description 2').getAttribute('id');

			await waitFor(() => {
				expect(popup.getAttribute('aria-labelledby')).toBe(secondTitleId);
			});
			await waitFor(() => {
				expect(popup.getAttribute('aria-describedby')).toBe(secondDescriptionId);
			});
			expect(secondTitleId).not.toBe(firstTitleId);
			expect(secondDescriptionId).not.toBe(firstDescriptionId);

			await user.click(screen.getByRole('button', { name: 'Change labels' }));

			await waitFor(() => {
				expect(popup).not.toHaveAttribute('aria-labelledby');
			});
			await waitFor(() => {
				expect(popup).not.toHaveAttribute('aria-describedby');
			});
		});

		describe('prop: onOpenChange', () => {
			it('reports no trigger when closing with an initial trigger id that is not mounted', async () => {
				const handleOpenChange = vi.fn();
				const actionsRef: { current: DialogRootActions | null } = { current: null };

				await render(
					svelte`
						<script lang="ts">let { actionsRef, handleOpenChange } = $props();</script>
						<Dialog.Root
							{actionsRef}
							defaultOpen
							defaultTriggerId="missing-trigger"
							modal={false}
							onOpenChange={handleOpenChange}
						>
							<Dialog.Portal>
								<Dialog.Popup>Dialog</Dialog.Popup>
							</Dialog.Portal>
						</Dialog.Root>
					`,
					{ props: { actionsRef, handleOpenChange } },
				);

				await act(async () => {
					actionsRef.current?.close();
				});

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![0]).toBe(false);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.imperativeAction);
				expect(handleOpenChange.mock.calls[0]![1].trigger).toBe(undefined);
			});

			it('calls onOpenChange with the reason for change when user clicks backdrop while the modal dialog is open', async () => {
				const handleOpenChange = vi.fn();

				const { user } = await render(TestDialog, {
					props: { rootProps: { defaultOpen: true, onOpenChange: handleOpenChange } },
				});

				await user.click(screen.getByRole('presentation', { hidden: true }));

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			});

			it('calls onOpenChange with the reason for change when user clicks outside while the non-modal dialog is open', async () => {
				const handleOpenChange = vi.fn();

				const { user } = await render(TestDialog, {
					props: {
						rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
					},
				});

				await user.click(document.body);

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			});

			describe.skipIf(isJSDOM)('clicks on user backdrop', () => {
				it('detects clicks on user backdrop', async () => {
					const handleOpenChange = vi.fn();

					const { user } = await render(TestDialog, {
						props: {
							rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
							popupProps: { style: { position: 'fixed', zIndex: 10 } },
							includeBackdrop: true,
						},
					});

					await user.click(screen.getByTestId('backdrop'));

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
				});

				it('does not change open state on non-main button clicks', async () => {
					const handleOpenChange = vi.fn();

					const { user } = await render(TestDialog, {
						props: {
							rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
							includeBackdrop: true,
						},
					});

					const backdrop = screen.getByTestId('backdrop');
					await user.pointer([{ target: backdrop }, { keys: '[MouseRight]', target: backdrop }]);

					expect(handleOpenChange.mock.calls.length).toBe(0);
				});
			});

			it('emits a single internal openchange when closing on Escape', async () => {
				const handleInternalOpenChange = vi.fn();
				const { user } = await render(
					svelte`
						<script lang="ts">
							import DialogOpenChangeSpy from './fixtures/DialogOpenChangeSpy.svelte';
							let { TestDialog, handleInternalOpenChange } = $props();
						</script>
						{#snippet children()}
							<DialogOpenChangeSpy onOpenChange={handleInternalOpenChange} />
							<p>Dialog content</p>
							<Dialog.Close>Close</Dialog.Close>
						{/snippet}
						<TestDialog rootProps={{ defaultOpen: true }} popupProps={{ children }} />
					`,
					{ props: { TestDialog, handleInternalOpenChange } },
				);

				await user.keyboard('[Escape]');
				await flushMicrotasks();

				expect(handleInternalOpenChange.mock.calls.length).toBe(1);
				expect(handleInternalOpenChange.mock.calls[0]![0]).toMatchObject({
					open: false,
					reason: REASONS.escapeKey,
				});
			});

			it('does not emit internal openchange when an Escape close is canceled', async () => {
				const handleInternalOpenChange = vi.fn();
				const { user } = await render(
					svelte`
						<script lang="ts">
							import DialogOpenChangeSpy from './fixtures/DialogOpenChangeSpy.svelte';
							let { TestDialog, handleInternalOpenChange } = $props();
						</script>
						{#snippet children()}
							<DialogOpenChangeSpy onOpenChange={handleInternalOpenChange} />
							<p>Dialog content</p>
							<Dialog.Close>Close</Dialog.Close>
						{/snippet}
						<TestDialog
							rootProps={{
								defaultOpen: true,
								onOpenChange: (nextOpen, eventDetails) => {
									if (!nextOpen) {
										eventDetails.cancel();
									}
								},
							}}
							popupProps={{ children }}
						/>
					`,
					{ props: { TestDialog, handleInternalOpenChange } },
				);

				await user.keyboard('[Escape]');
				await flushMicrotasks();

				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(handleInternalOpenChange.mock.calls.length).toBe(0);
			});
		});

		describe('prop: disablePointerDismissal', () => {
			it.each([
				{ disablePointerDismissal: true, expectDismissed: false, outcome: 'does not close' },
				{ disablePointerDismissal: false, expectDismissed: true, outcome: 'closes' },
				{ disablePointerDismissal: undefined, expectDismissed: true, outcome: 'closes' },
			])(
				'$outcome the dialog when clicking outside if disablePointerDismissal=$disablePointerDismissal',
				async ({ disablePointerDismissal, expectDismissed }) => {
					const handleOpenChange = vi.fn();

					await render(
						svelte`
							<script lang="ts">let { TestDialog, rootProps } = $props();</script>
							<div data-testid="outside"><TestDialog {rootProps} /></div>
						`,
						{
							props: {
								TestDialog,
								rootProps: {
									defaultOpen: true,
									onOpenChange: handleOpenChange,
									disablePointerDismissal,
									modal: false,
								},
							},
						},
					);

					const outside = screen.getByTestId('outside');

					fireEvent.mouseDown(outside);
					fireEvent.click(outside);
					expect(handleOpenChange.mock.calls.length === 1).toBe(expectDismissed);
					expect(screen.queryByRole('dialog') === null).toBe(expectDismissed);
				},
			);
		});

		describe('outside press event with backdrops', () => {
			it('uses intentional outside press with user backdrop (mouse): closes on click, not on mousedown', async () => {
				const handleOpenChange = vi.fn();

				await render(TestDialog, {
					props: {
						rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
						includeBackdrop: true,
					},
				});

				const backdrop = screen.getByTestId('backdrop');

				fireEvent.mouseDown(backdrop);
				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(handleOpenChange.mock.calls.length).toBe(0);

				fireEvent.click(backdrop);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(handleOpenChange.mock.calls.length).toBe(1);
			});

			it('uses intentional outside press with internal backdrop (modal=true): closes on click, not on mousedown', async () => {
				const handleOpenChange = vi.fn();

				await render(TestDialog, {
					props: { rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true } },
				});

				const internalBackdrop = screen.getByRole('presentation', { hidden: true });

				fireEvent.mouseDown(internalBackdrop);
				expect(screen.queryByRole('dialog')).not.toBe(null);
				expect(handleOpenChange.mock.calls.length).toBe(0);

				fireEvent.click(internalBackdrop);
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				expect(handleOpenChange.mock.calls.length).toBe(1);
			});

			it('closing via intentional outside press with user backdrop (modal=true): works when portaled into a shadow DOM', async () => {
				const handleOpenChange = vi.fn();

				const container = document.body.appendChild(document.createElement('div'));
				const shadowRoot = container.attachShadow({ mode: 'open' });

				await render(TestDialog, {
					props: {
						rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true },
						portalProps: { container: shadowRoot },
						includeBackdrop: true,
					},
				});

				const backdrop = shadowRoot.querySelector('[data-testid="backdrop"]') as HTMLElement;

				fireEvent.click(backdrop);
				await waitFor(() => {
					expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
				});
				expect(handleOpenChange.mock.calls.length).toBe(1);
			});

			it('closing via outside press: works when clicking another element inside the same shadow root', async () => {
				const handleOpenChange = vi.fn();

				const host = document.body.appendChild(document.createElement('div'));
				const shadowRoot = host.attachShadow({ mode: 'open' });
				const container = document.createElement('div');
				shadowRoot.appendChild(container);

				try {
					await render(
						svelte`
							<script lang="ts">let { TestDialog, rootProps, portalProps } = $props();</script>
							<button data-testid="outside">Outside</button>
							<TestDialog {rootProps} {portalProps} />
						`,
						{
							props: {
								TestDialog,
								rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
								portalProps: { container: shadowRoot },
							},
							container,
						},
					);

					const outsideButton = shadowRoot.querySelector('[data-testid="outside"]') as HTMLElement;

					fireEvent.click(outsideButton);

					await waitFor(() => {
						expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
					});

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
				} finally {
					await act(async () => {
						host.remove();
					});
				}
			});

			it('closing via outside press: works when clicking outside the shadow root', async () => {
				const handleOpenChange = vi.fn();

				const host = document.body.appendChild(document.createElement('div'));
				const shadowRoot = host.attachShadow({ mode: 'open' });
				const container = document.createElement('div');
				shadowRoot.appendChild(container);

				try {
					await render(TestDialog, {
						props: {
							rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
							portalProps: { container: shadowRoot },
						},
						container,
					});

					fireEvent.click(document.body);

					await waitFor(() => {
						expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
					});

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
				} finally {
					await act(async () => {
						host.remove();
					});
				}
			});

			it('closing via outside press: works for a modal dialog when clicking outside the shadow root', async () => {
				const handleOpenChange = vi.fn();

				const host = document.body.appendChild(document.createElement('div'));
				const shadowRoot = host.attachShadow({ mode: 'open' });
				const container = document.createElement('div');
				shadowRoot.appendChild(container);

				try {
					await render(TestDialog, {
						props: {
							rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: true },
							portalProps: { container: shadowRoot },
						},
						container,
					});

					fireEvent.click(document.body);

					await waitFor(() => {
						expect(shadowRoot.querySelector('[role="dialog"]')).toBe(null);
					});

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
				} finally {
					await act(async () => {
						host.remove();
					});
				}
			});
		});

		it.skipIf(isJSDOM)('waits for the exit transition to finish before unmounting', async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const notifyTransitionEnd = vi.fn();

			const { setProps } = await render(
				svelte`
					<script lang="ts">let { TestDialog, open, notifyTransitionEnd } = $props();</script>
					{@html '<style>.dialog { opacity: 0; transition: opacity 200ms; } .dialog[data-open] { opacity: 1; }</style>'}
					<TestDialog
						rootProps={{ open, modal: false }}
						portalProps={{ keepMounted: true }}
						popupProps={{ class: 'dialog', ontransitionend: notifyTransitionEnd, children: null }}
					/>
				`,
				{ props: { TestDialog, open: true, notifyTransitionEnd } },
			);

			await setProps({ open: false });
			expect(screen.queryByRole('dialog')).not.toBe(null);

			await waitFor(() => {
				expect(screen.queryByRole('dialog')).toBe(null);
			});

			expect(notifyTransitionEnd.mock.calls.length).toBe(1);
		});

		describe('prop: modal', () => {
			it('makes other interactive elements on the page inert when a modal dialog is open', async () => {
				await render(TestDialog, { props: { rootProps: { defaultOpen: true, modal: true } } });

				expect(screen.getByRole('presentation', { hidden: true })).not.toBe(null);
			});

			it('does not make other interactive elements on the page inert when a non-modal dialog is open', async () => {
				await render(TestDialog, { props: { rootProps: { defaultOpen: true, modal: false } } });

				expect(screen.queryByRole('presentation')).toBe(null);
			});

			it('should render an internal backdrop when `true`', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestDialog } = $props();</script>
						<div>
							<TestDialog rootProps={{ modal: true }} />
							<button>Outside</button>
						</div>
					`,
					{ props: { TestDialog } },
				);

				const trigger = screen.getByTestId('trigger');

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const popup = screen.getByRole('dialog');

				// focus guard -> internal backdrop
				expect(popup.previousElementSibling?.previousElementSibling).toHaveAttribute(
					'role',
					'presentation',
				);
			});

			it('should not render an internal backdrop when `false`', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestDialog } = $props();</script>
						<div>
							<TestDialog rootProps={{ modal: false }} />
							<button>Outside</button>
						</div>
					`,
					{ props: { TestDialog } },
				);

				const trigger = screen.getByTestId('trigger');

				await user.click(trigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const popup = screen.getByRole('dialog');

				// focus guard -> internal backdrop
				expect(popup.previousElementSibling?.previousElementSibling).toBe(null);
			});
		});

		it('does not dismiss previous modal dialog when clicking new modal dialog', async () => {
			const { user } = await render(
				svelte`
					<script lang="ts">
						let { TestDialog } = $props();
						let openNested = $state(false);
						let openNested2 = $state(false);
					</script>
					{#snippet nested1()}<button onclick={() => (openNested = true)}>Open nested 1</button>{/snippet}
					{#snippet nested2()}<button onclick={() => (openNested2 = true)}>Open nested 2</button>{/snippet}
					<div>
						<TestDialog triggerProps={{ children: 'Open base' }} popupProps={{ children: nested1 }} />
						<TestDialog
							rootProps={{ open: openNested, onOpenChange: (value) => (openNested = value) }}
							popupProps={{ children: nested2 }}
						/>
						<TestDialog
							rootProps={{ open: openNested2, onOpenChange: (value) => (openNested2 = value) }}
							popupProps={{ children: 'Final nested' }}
						/>
					</div>
				`,
				{ props: { TestDialog } },
			);

			const trigger = screen.getByRole('button', { name: 'Open base' });
			await user.click(trigger);

			const nestedButton1 = screen.getByRole('button', { name: 'Open nested 1' });
			await user.click(nestedButton1);

			const nestedButton2 = screen.getByRole('button', { name: 'Open nested 2' });
			await user.click(nestedButton2);

			const finalDialog = screen.getByText('Final nested');

			expect(finalDialog).not.toBe(null);
		});

		it('dismisses non-nested dialogs one by one', async () => {
			await render(
				svelte`
					<script lang="ts">
						let { TestDialog } = $props();
						let openNested = $state(false);
						let openNested2 = $state(false);
					</script>
					{#snippet nested1()}<button onclick={() => (openNested = true)}>Open nested 1</button>{/snippet}
					{#snippet nested2()}<button onclick={() => (openNested2 = true)}>Open nested 2</button>{/snippet}
					<div>
						<TestDialog
							triggerProps={{ children: 'Open base' }}
							popupProps={{ 'data-testid': 'level-1', children: nested1 }}
						/>
						<TestDialog
							rootProps={{ open: openNested, onOpenChange: (value) => (openNested = value) }}
							popupProps={{ 'data-testid': 'level-2', children: nested2 }}
						/>
						<TestDialog
							rootProps={{ open: openNested2, onOpenChange: (value) => (openNested2 = value) }}
							popupProps={{ 'data-testid': 'level-3', children: 'Final nested' }}
						/>
					</div>
				`,
				{ props: { TestDialog } },
			);

			const trigger = screen.getByRole('button', { name: 'Open base' });
			fireEvent.click(trigger);

			const nestedButton1 = screen.getByRole('button', { name: 'Open nested 1' });
			fireEvent.click(nestedButton1);

			const nestedButton2 = screen.getByRole('button', { name: 'Open nested 2' });
			fireEvent.click(nestedButton2);

			const backdrops = Array.from(document.querySelectorAll('[role="presentation"]'));
			fireEvent.click(backdrops[backdrops.length - 1]!);

			await waitFor(() => {
				expect(screen.queryByTestId('level-3')).toBe(null);
			});

			expect(screen.getByTestId('level-2')).toBeInTheDocument();
			expect(screen.getByTestId('level-1')).toBeInTheDocument();

			fireEvent.click(backdrops[backdrops.length - 2]!);

			await waitFor(() => {
				expect(screen.queryByTestId('level-2')).toBe(null);
			});

			expect(screen.getByTestId('level-1')).toBeInTheDocument();

			fireEvent.click(backdrops[backdrops.length - 3]!);

			await waitFor(() => {
				expect(screen.queryByTestId('level-1')).toBe(null);
			});
		});

		describe.skipIf(isJSDOM)('nested popups', () => {
			it('should not dismiss the dialog when dismissing outside a nested modal menu', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestDialog } = $props();</script>
						{#snippet children()}
							<Menu.Root>
								<Menu.Trigger>Open menu</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner data-testid="menu-positioner">
										<Menu.Popup>
											<Menu.Item>Item</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						{/snippet}
						<TestDialog popupProps={{ children }} />
					`,
					{ props: { TestDialog } },
				);

				const dialogTrigger = screen.getByRole('button', { name: 'Open' });
				await user.click(dialogTrigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const menuTrigger = screen.getByRole('button', { name: 'Open menu' });

				await user.click(menuTrigger);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				const menuPositioner = screen.getByTestId('menu-positioner');
				const menuInternalBackdrop = menuPositioner.previousElementSibling as HTMLElement;

				await user.click(menuInternalBackdrop);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).toBe(null);
				});
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const dialogPopup = screen.getByTestId('dialog-popup');
				const dialogInternalBackdrop = dialogPopup.previousElementSibling
					?.previousElementSibling as HTMLElement;

				await user.click(dialogInternalBackdrop);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
			});

			// PENDING(select): Select is still the snapshot's, not a Base UI 1.9 port (no internal
			// backdrop next to the positioner). Unskip when it lands.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('should not dismiss the dialog when dismissing outside a nested select popup', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestDialog } = $props();</script>
						{#snippet children()}
							<Select.Root>
								<Select.Trigger data-testid="select-trigger">Open select</Select.Trigger>
								<Select.Portal>
									<Select.Positioner data-testid="select-positioner">
										<Select.Popup>
											<Select.Item>Item</Select.Item>
										</Select.Popup>
									</Select.Positioner>
								</Select.Portal>
							</Select.Root>
						{/snippet}
						<TestDialog popupProps={{ children }} />
					`,
					{ props: { TestDialog } },
				);

				const dialogTrigger = screen.getByRole('button', { name: 'Open' });
				await user.click(dialogTrigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const selectTrigger = screen.getByTestId('select-trigger');

				await user.click(selectTrigger);

				await waitFor(() => {
					expect(screen.queryByRole('listbox')).not.toBe(null);
				});

				const selectPositioner = screen.getByTestId('select-positioner');
				const selectInternalBackdrop = selectPositioner.previousElementSibling as HTMLElement;

				await user.click(selectInternalBackdrop);

				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});
				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				const dialogPopup = screen.getByTestId('dialog-popup');
				const dialogInternalBackdrop = dialogPopup.previousElementSibling
					?.previousElementSibling as HTMLElement;

				await user.click(dialogInternalBackdrop);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
			});

			// PENDING(menu): Menu is still the snapshot's, not a Base UI 1.9 port (Menu.Item has no
			// `render` snippet to compose the dialog trigger). Unskip when it lands.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('should not close the parent menu when Escape is pressed in a nested dialog', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">let { TestDialog } = $props();</script>
						{#snippet triggerWrapper(trigger)}
							<Menu.Item closeOnClick={false} nativeButton>
								{#snippet render(props)}{@render trigger(props)}{/snippet}
							</Menu.Item>
						{/snippet}
						<Menu.Root>
							<Menu.Trigger>Open menu</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<TestDialog triggerProps={{ children: 'Open dialog' }} {triggerWrapper} />
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					`,
					{ props: { TestDialog } },
				);

				const menuTrigger = screen.getByRole('button', { name: 'Open menu' });
				await user.click(menuTrigger);

				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});

				const dialogTrigger = screen.getByRole('menuitem', { name: 'Open dialog' });
				await user.click(dialogTrigger);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).not.toBe(null);
				});

				await user.keyboard('[Escape]');

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
				await waitFor(() => {
					expect(screen.queryByRole('menu')).not.toBe(null);
				});
			});
		});

		describe.skipIf(isJSDOM)('pointerdown removal', () => {
			it('moves focus to the popup when a focused child is removed on pointerdown and outside press still dismisses', async () => {
				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestDialog } = $props();
							let showButton = $state(true);
						</script>
						{#snippet children()}
							{#if showButton}
								<button data-testid="remove" onpointerdown={() => (showButton = false)}>
									Remove on pointer down
								</button>
							{/if}
						{/snippet}
						<TestDialog rootProps={{ defaultOpen: true, modal: 'trap-focus' }} popupProps={{ children }} />
					`,
					{ props: { TestDialog } },
				);

				const removeButton = screen.getByTestId('remove');
				await waitFor(() => {
					expect(removeButton).toHaveFocus();
				});
				fireEvent.pointerDown(removeButton);

				const popup = screen.getByTestId('dialog-popup');
				await waitFor(() => {
					expect(popup).toHaveFocus();
				});

				await user.click(document.body);

				await waitFor(() => {
					expect(screen.queryByRole('dialog')).toBe(null);
				});
			});

			// PENDING(number-field): NumberField is still the snapshot's, not a Base UI 1.9 port
			// (ScrubArea pointer lock). Unskip when it lands.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('dismisses on first outside click after NumberField scrub interaction (pointer lock path)', async () => {
				const originalRequestPointerLock = Element.prototype.requestPointerLock;
				const requestPointerLockSpy = vi.fn(() => Promise.resolve());

				try {
					Element.prototype.requestPointerLock =
						requestPointerLockSpy as typeof originalRequestPointerLock;

					await render(
						svelte`
							<script lang="ts">let { ContainedTriggerDialog } = $props();</script>
							{#snippet children()}
								<NumberField.Root defaultValue={100}>
									<NumberField.ScrubArea data-testid="scrub-area">
										<span>Amount</span>
									</NumberField.ScrubArea>
									<NumberField.Input aria-label="Amount" />
								</NumberField.Root>
							{/snippet}
							<ContainedTriggerDialog rootProps={{ defaultOpen: true, modal: false }} popupProps={{ children }} />
						`,
						{ props: { ContainedTriggerDialog } },
					);

					const scrubArea = screen.getByTestId('scrub-area');

					fireEvent.pointerDown(scrubArea, { pointerType: 'mouse', button: 0 });
					fireEvent.mouseDown(scrubArea, { button: 0 });
					fireEvent.pointerUp(document.body, { pointerType: 'mouse', button: 0 });
					fireEvent.mouseUp(document.body, { button: 0 });
					await flushMicrotasks();

					fireEvent.click(document.body);

					await waitFor(() => {
						expect(screen.queryByRole('dialog')).toBe(null);
					});
					expect(requestPointerLockSpy.mock.calls.length).toBe(1);
				} finally {
					Element.prototype.requestPointerLock = originalRequestPointerLock;
				}
			});
		});

		describe.skipIf(isJSDOM)('prop: onOpenChangeComplete', () => {
			it('waits for a restarted enter animation to finish', async () => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				const onOpenChangeComplete = vi.fn();

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestDialog, onOpenChangeComplete } = $props();
							let open = $state(false);
							let variant = $state<'a' | 'b'>('a');
						</script>
						<div>
							{@html '<style>@keyframes test-enter-a { from { opacity: 0; } } @keyframes test-enter-b { from { opacity: 0; } } .animation-test-indicator.animation-a[data-open] { animation: test-enter-a 50ms linear; } .animation-test-indicator.animation-b[data-open] { animation: test-enter-b 50ms linear; }</style>'}
							<button onclick={() => (open = true)}>Open externally</button>
							<button onclick={() => (variant = variant === 'a' ? 'b' : 'a')}>Swap animation</button>
							<TestDialog
								rootProps={{ open, onOpenChange: (value) => (open = value), onOpenChangeComplete }}
								popupProps={{ class: 'animation-test-indicator animation-' + variant }}
							/>
						</div>
					`,
					{ props: { TestDialog, onOpenChangeComplete } },
				);

				const openButton = screen.getByText('Open externally');
				await user.click(openButton);

				const popup = screen.getByTestId('dialog-popup');
				await waitFor(() => {
					expect(popup.getAnimations().length).not.toBe(0);
				});

				const swapButton = screen.getByText('Swap animation');
				await user.click(swapButton);

				await flushMicrotasks();
				expect(onOpenChangeComplete.mock.calls.length).toBe(0);

				await waitFor(() => {
					expect(onOpenChangeComplete.mock.calls.length).toBe(1);
				});
				expect(onOpenChangeComplete.mock.calls[0]![0]).toBe(true);
			});

			it('does not get called on open when dismissed during the enter animation', async () => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				const onOpenChangeComplete = vi.fn();

				const { user } = await render(
					svelte`
						<script lang="ts">
							let { TestDialog, onOpenChangeComplete } = $props();
							let open = $state(false);
						</script>
						<div>
							{@html '<style>.animation-test-indicator { opacity: 0; transition: opacity 200ms linear; } .animation-test-indicator[data-open] { opacity: 1; } .animation-test-indicator[data-open][data-starting-style] { opacity: 0; } .animation-test-indicator[data-ending-style] { opacity: 0; }</style>'}
							<button onclick={() => (open = true)}>Open externally</button>
							<TestDialog
								rootProps={{ open, onOpenChange: (value) => (open = value), onOpenChangeComplete }}
								popupProps={{ class: 'animation-test-indicator' }}
							/>
						</div>
					`,
					{ props: { TestDialog, onOpenChangeComplete } },
				);

				const openButton = screen.getByText('Open externally');
				await user.click(openButton);

				await waitFor(() => {
					expect(screen.queryByTestId('dialog-popup')).not.toBe(null);
				});

				const popup = screen.getByTestId('dialog-popup');
				await waitFor(() => {
					// A running animation implies at least one animation exists.
					expect(popup.getAnimations().some((anim) => anim.playState !== 'finished')).toBe(true);
				});

				await user.click(document.body);

				await waitFor(() => {
					expect(screen.queryByTestId('dialog-popup')).toBe(null);
				});

				expect(onOpenChangeComplete.mock.calls.length).toBe(1);
				expect(onOpenChangeComplete.mock.calls[0]![0]).toBe(false);
			});
		});
	});

	it('does not close on a right-button outside press', async () => {
		const handleOpenChange = vi.fn();

		await render(
			svelte`
				<script lang="ts">let { handleOpenChange } = $props();</script>
				<div>
					<button data-testid="outside">Outside</button>
					<Dialog.Root defaultOpen modal="trap-focus" onOpenChange={handleOpenChange}>
						<Dialog.Portal>
							<Dialog.Popup>Dialog</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				</div>
			`,
			{ props: { handleOpenChange } },
		);

		fireEvent.pointerDown(screen.getByTestId('outside'), {
			bubbles: true,
			button: 2,
			pointerType: 'mouse',
		});

		await flushMicrotasks();

		expect(screen.getByRole('dialog')).not.toBe(null);
		expect(handleOpenChange.mock.calls.length).toBe(0);
	});

	describe('closed shadow root', () => {
		let host: HTMLElement;
		let shadowRoot: ShadowRoot;
		let container: HTMLElement;

		beforeEach(() => {
			host = document.body.appendChild(document.createElement('div'));
			shadowRoot = host.attachShadow({ mode: 'closed' });
			container = shadowRoot.appendChild(document.createElement('div'));
		});

		afterEach(async () => {
			await act(async () => {
				host.remove();
			});
		});

		async function query(testId: string) {
			const selector = `[data-testid="${testId}"]`;
			return waitFor(() => {
				const element = shadowRoot.querySelector(selector) ?? document.querySelector(selector);
				expect(element).not.toBe(null);
				return element as HTMLElement;
			});
		}

		async function click(testId: string) {
			const element = await query(testId);
			// For trusted input, the browser flushes pending updates before the press reaches the
			// shadow host. Base UI does this with ReactDOM.flushSync; Svelte's flushSync is the same.
			const flush = () => flushSync();
			shadowRoot.addEventListener('click', flush);
			try {
				element.click();
			} finally {
				shadowRoot.removeEventListener('click', flush);
			}
			await flushMicrotasks();
		}

		type PortalContainer = 'shadow root' | 'body' | undefined;

		const resolveContainer = (target: PortalContainer) =>
			target && { 'shadow root': shadowRoot, body: document.body }[target];

		const nestedKinds = [
			{ name: 'modal dialog', modal: true },
			{ name: 'non-modal dialog', modal: false },
			{ name: 'alert dialog', modal: true },
		];

		// `undefined` means the portal's default: the parent portal's node, else the body.
		const portalSetups: Array<{ outer: PortalContainer; nested: PortalContainer }> = [
			{ outer: 'shadow root', nested: undefined },
			{ outer: 'shadow root', nested: 'shadow root' },
			{ outer: 'shadow root', nested: 'body' },
			{ outer: undefined, nested: undefined },
			{ outer: undefined, nested: 'shadow root' },
		];

		describe.for(nestedKinds)('nested $name', (nestedKind) => {
			it.for(portalSetups)(
				'keeps the parent open on close (outer: $outer, nested: $nested)',
				async ({ outer, nested }) => {
					const handleOpenChange = vi.fn();

					await render(
						svelte`
							<script lang="ts">
								let { kind, modal, handleOpenChange, outerContainer, nestedContainer } = $props();
							</script>
							<Dialog.Root defaultOpen {modal} onOpenChange={handleOpenChange}>
								<Dialog.Portal container={outerContainer}>
									{#if modal}<Dialog.Backdrop />{/if}
									<Dialog.Popup data-testid="outer">
										{#if kind === 'modal dialog'}
											<Dialog.Root>
												<Dialog.Trigger data-testid="open-nested">Open nested</Dialog.Trigger>
												<Dialog.Portal container={nestedContainer}>
													<Dialog.Backdrop />
													<Dialog.Popup data-testid="nested">
														<Dialog.Close data-testid="close-nested">Close</Dialog.Close>
													</Dialog.Popup>
												</Dialog.Portal>
											</Dialog.Root>
										{:else if kind === 'non-modal dialog'}
											<Dialog.Root modal={false}>
												<Dialog.Trigger data-testid="open-nested">Open nested</Dialog.Trigger>
												<Dialog.Portal container={nestedContainer}>
													<Dialog.Popup data-testid="nested">
														<Dialog.Close data-testid="close-nested">Close</Dialog.Close>
													</Dialog.Popup>
												</Dialog.Portal>
											</Dialog.Root>
										{:else}
											<AlertDialog.Root>
												<AlertDialog.Trigger data-testid="open-nested">Open nested</AlertDialog.Trigger>
												<AlertDialog.Portal container={nestedContainer}>
													<AlertDialog.Backdrop />
													<AlertDialog.Popup data-testid="nested">
														<AlertDialog.Close data-testid="close-nested">Close</AlertDialog.Close>
													</AlertDialog.Popup>
												</AlertDialog.Portal>
											</AlertDialog.Root>
										{/if}
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						`,
						{
							props: {
								kind: nestedKind.name,
								modal: nestedKind.modal,
								handleOpenChange,
								outerContainer: resolveContainer(outer),
								nestedContainer: resolveContainer(nested),
							},
							container,
						},
					);

					await click('open-nested');
					await query('nested');

					await click('close-nested');

					expect(await query('outer')).not.toBe(null);
					expect(shadowRoot.querySelector('[data-testid="nested"]')).toBe(null);
					expect(document.querySelector('[data-testid="nested"]')).toBe(null);
					expect(handleOpenChange).not.toHaveBeenCalled();
				},
			);
		});

		it('still dismisses on a press outside the popup', async () => {
			const handleOpenChange = vi.fn();

			await render(
				svelte`
					<script lang="ts">let { handleOpenChange, shadowRoot } = $props();</script>
					<div data-testid="outside">Outside</div>
					<Dialog.Root defaultOpen modal={false} onOpenChange={handleOpenChange}>
						<Dialog.Portal container={shadowRoot}>
							<Dialog.Popup data-testid="outer" />
						</Dialog.Portal>
					</Dialog.Root>
				`,
				{ props: { handleOpenChange, shadowRoot }, container },
			);

			await query('outer');
			await click('outside');

			expect(shadowRoot.querySelector('[data-testid="outer"]')).toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		});
	});

	describe.skipIf(isJSDOM)('touch outside press', () => {
		function createTouch(
			target: EventTarget,
			point: { clientX: number; clientY: number },
			identifier = 1,
		) {
			return new Touch({ identifier, target, ...point });
		}

		// Simulates a finger tapping outside the dialog: a `touchstart`, a small
		// (~6px) `touchmove` that marks the press as a dismiss without crossing the
		// 10px threshold that would dismiss during the move itself, and a `touchend`
		// whose lifted point is reported in `changedTouches` (`touches` is empty),
		// mirroring real browsers.
		function tapOutside(element: HTMLElement) {
			const start = { clientX: 50, clientY: 50 };
			const end = { clientX: 50, clientY: 56 };

			fireEvent.touchStart(element, { bubbles: true, touches: [createTouch(element, start)] });
			fireEvent.touchMove(element, { bubbles: true, touches: [createTouch(element, end)] });
			fireEvent.touchEnd(element, { bubbles: true, changedTouches: [createTouch(element, end)] });
		}

		const OutsideDialog = svelte`
			<script lang="ts">let { modal, handleOpenChange } = $props();</script>
			<div>
				<button data-testid="outside">Outside</button>
				<Dialog.Root defaultOpen {modal} onOpenChange={handleOpenChange}>
					<Dialog.Portal>
						<Dialog.Popup>Dialog</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</div>
		`;

		async function expectClosesOnTouchTapOutside(modal: false | 'trap-focus') {
			const handleOpenChange = vi.fn();

			await render(OutsideDialog, { props: { modal, handleOpenChange } });

			expect(screen.queryByRole('dialog')).not.toBe(null);

			tapOutside(screen.getByTestId('outside'));

			await waitFor(() => {
				expect(screen.queryByRole('dialog')).toBe(null);
			});
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		}

		it('closes a non-modal dialog without a backdrop', async () => {
			await expectClosesOnTouchTapOutside(false);
		});

		it('closes a trap-focus dialog without a backdrop', async () => {
			await expectClosesOnTouchTapOutside('trap-focus');
		});

		it('does not close when another touch is still active on touchend', async () => {
			const handleOpenChange = vi.fn();

			await render(OutsideDialog, { props: { modal: false, handleOpenChange } });

			const outside = screen.getByTestId('outside');
			const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
			const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 });
			const touch1End = createTouch(outside, { clientX: 50, clientY: 56 });

			fireEvent.touchStart(outside, { bubbles: true, touches: [touch1Start, touch2Start] });
			fireEvent.touchMove(outside, { bubbles: true, touches: [touch1End, touch2Start] });
			fireEvent.touchEnd(outside, {
				bubbles: true,
				changedTouches: [touch1End],
				touches: [touch2Start],
			});

			await flushMicrotasks();

			expect(screen.queryByRole('dialog')).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it('does not close when two touches are lifted simultaneously on touchend', async () => {
			const handleOpenChange = vi.fn();

			await render(OutsideDialog, { props: { modal: false, handleOpenChange } });

			const outside = screen.getByTestId('outside');
			const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
			const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 });
			const touch1End = createTouch(outside, { clientX: 50, clientY: 56 });
			const touch2End = createTouch(outside, { clientX: 70, clientY: 76 });

			fireEvent.touchStart(outside, { bubbles: true, touches: [touch1Start, touch2Start] });
			fireEvent.touchMove(outside, { bubbles: true, touches: [touch1End, touch2End] });
			fireEvent.touchEnd(outside, {
				bubbles: true,
				changedTouches: [touch1End, touch2End],
				touches: [],
			});

			await flushMicrotasks();

			expect(screen.queryByRole('dialog')).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it('does not close when multiple touches move past the drag dismissal threshold', async () => {
			const handleOpenChange = vi.fn();

			await render(OutsideDialog, { props: { modal: false, handleOpenChange } });

			const outside = screen.getByTestId('outside');
			const touch1Start = createTouch(outside, { clientX: 50, clientY: 50 });
			const touch2Start = createTouch(outside, { clientX: 70, clientY: 70 }, 2);
			const touch1Move = createTouch(outside, { clientX: 50, clientY: 70 });
			const touch2Move = createTouch(outside, { clientX: 70, clientY: 90 }, 2);

			fireEvent.touchStart(outside, { bubbles: true, touches: [touch1Start, touch2Start] });
			fireEvent.touchMove(outside, { bubbles: true, touches: [touch1Move, touch2Move] });

			await flushMicrotasks();

			expect(screen.queryByRole('dialog')).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it('closes as soon as a single touch moves past the drag dismissal threshold', async () => {
			const handleOpenChange = vi.fn();

			await render(OutsideDialog, { props: { modal: false, handleOpenChange } });

			const outside = screen.getByTestId('outside');
			const touchStart = createTouch(outside, { clientX: 50, clientY: 50 });
			const touchMove = createTouch(outside, { clientX: 50, clientY: 70 });

			fireEvent.touchStart(outside, { bubbles: true, touches: [touchStart] });
			fireEvent.touchMove(outside, { bubbles: true, touches: [touchMove] });

			await waitFor(() => {
				expect(screen.queryByRole('dialog')).toBe(null);
			});
			expect(handleOpenChange.mock.calls.length).toBe(1);
			expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
		});
	});

	describe('external scroll lock handoff', () => {
		afterEach(() => {
			document.documentElement.removeAttribute('style');
			document.body.removeAttribute('style');
			document.body.removeAttribute('data-scroll-locked');
		});

		// Each entry reproduces a real third-party locker's exact DOM mechanism. Their cleanup is
		// deferred past our own deferred lock, which is what an exit animation does in practice.
		describe.skipIf(isJSDOM)('when a third-party overlay is still unlocking', () => {
			describe.for([
				{
					name: 'react-remove-scroll, via an attribute and a stylesheet',
					lock: () => {
						const style = document.createElement('style');
						style.textContent = 'body[data-scroll-locked]{overflow:hidden!important;}';
						document.head.appendChild(style);
						document.body.setAttribute('data-scroll-locked', '1');
						return () => {
							style.remove();
							document.body.removeAttribute('data-scroll-locked');
						};
					},
				},
				{
					name: 'silk-hq, via the <body> overflow shorthand',
					lock: () => {
						document.body.style.setProperty('overflow', 'hidden');
						return () => document.body.style.removeProperty('overflow');
					},
				},
				{
					name: 'Ariakit, via <html> overflow longhands',
					lock: () => {
						const { style } = document.documentElement;
						style.setProperty('scrollbar-gutter', 'stable');
						style.setProperty('overflow-x', 'hidden');
						style.setProperty('overflow-y', 'hidden');
						return () => {
							style.removeProperty('scrollbar-gutter');
							style.removeProperty('overflow-x');
							style.removeProperty('overflow-y');
						};
					},
				},
			])('$name', ({ lock }) => {
				it('keeps the page locked until it takes over, and unlocks on close', async () => {
					await render(
						svelte`
							<script lang="ts">
								import { Timeout } from '../../../src/base/utils/useTimeout.js';
								let { lock } = $props();
								let open = $state(false);
								const timeout = Timeout.create();
								$effect(() => timeout.disposeEffect());
							</script>
							<button
								onclick={() => {
									timeout.start(200, lock());
									open = true;
								}}
							>
								Open dialog
							</button>
							<Dialog.Root {open} onOpenChange={(value) => (open = value)}>
								<Dialog.Portal>
									<Dialog.Popup>
										<Dialog.Close>Close dialog</Dialog.Close>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						`,
						{ props: { lock } },
					);
					expect(`initial: ${isPageLocked()}`).toBe('initial: false');

					fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
					await waitFor(() => {
						expect(screen.queryByRole('dialog')).not.toBe(null);
					});

					// Spans the external unlock at 200ms: there must be no gap where the page scrolls.
					for (const at of [0, 120, 260, 400]) {
						// oxlint-disable-next-line no-await-in-loop
						await act(async () => {
							await wait(at === 0 ? 0 : 140);
						});
						expect(`t${at}: ${isPageLocked()}`).toBe(`t${at}: true`);
					}

					fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
					await waitFor(() => {
						expect(screen.queryByRole('dialog')).toBe(null);
					});
					await waitFor(() => {
						expect(`after close: ${isPageLocked()}`).toBe('after close: false');
					});
				});
			});
		});

		it('locks immediately when an external <body> lock cannot affect the page', async () => {
			// <html> owns the viewport scroll, so `overflow: hidden` on <body> leaves the page
			// scrollable and must not be mistaken for an effective lock.
			document.documentElement.style.overflowY = 'scroll';
			document.body.style.overflowY = 'hidden';

			await render(svelte`
				<Dialog.Root defaultOpen>
					<Dialog.Portal>
						<Dialog.Popup>
							<Dialog.Close>Close dialog</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			`);

			// Flush the scroll locker's deferred lock, scheduled on a 0ms timeout.
			await act(async () => {
				await wait(0);
			});

			expect(hasOwnScrollLock(document)).toBe(true);

			fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
			await waitFor(() => {
				expect(hasOwnScrollLock(document)).toBe(false);
			});
		});
	});

	// PENDING(menu): Menu is still the snapshot's, not a Base UI 1.9 port (Menu.Item composing a
	// detached Dialog.Trigger). Restore Base UI's `it.skipIf(isJSDOM)` when it lands.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('returns focus to the menu trigger when a detached dialog trigger unmounts', async () => {
		const { user } = await render(svelte`
			<script lang="ts">
				const dialogHandle = Dialog.createHandle();
			</script>
			<Menu.Root>
				<Menu.Trigger>Open menu</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Item nativeButton>
								{#snippet render(props)}<Dialog.Trigger handle={dialogHandle} {...props} />{/snippet}
								Open dialog
							</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>

			<Dialog.Root handle={dialogHandle}>
				<Dialog.Portal>
					<Dialog.Popup>Dialog content</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		`);

		const menuTrigger = screen.getByRole('button', { name: 'Open menu' });
		await user.click(menuTrigger);

		const menu = await screen.findByRole('menu');
		await waitFor(() => {
			expect(menu).toHaveFocus();
		});

		const dialogTrigger = await screen.findByRole('menuitem', { name: 'Open dialog' });
		await user.click(dialogTrigger);

		await screen.findByRole('dialog');
		await waitFor(() => {
			expect(screen.queryByRole('menu')).toBe(null);
		});

		await user.keyboard('[Escape]');

		await waitFor(() => {
			expect(screen.queryByRole('dialog')).toBe(null);
		});
		await waitFor(() => {
			expect(menuTrigger).toHaveFocus();
		});
	});

	it.skipIf(isJSDOM)(
		'keeps focus trapped when dialog content contains a non-scrollable scroll area',
		async () => {
			const { user } = await render(
				svelte`
				<script lang="ts">let { ContainedTriggerDialog } = $props();</script>
				{#snippet children()}
					<ScrollArea.Root style={{ width: 200, height: 200 }}>
						<ScrollArea.Viewport data-testid="viewport" style={{ width: '100%', height: '100%' }}>
							<div style="width: 100px; height: 100px">Non-scrollable content</div>
						</ScrollArea.Viewport>
					</ScrollArea.Root>
				{/snippet}
				<div>
					<button data-testid="outside-before">Outside before</button>
					<ContainedTriggerDialog
						rootProps={{ defaultOpen: true, modal: 'trap-focus' }}
						popupProps={{ children }}
						omitTrigger
					/>
					<button data-testid="outside-after">Outside after</button>
				</div>
			`,
				{ props: { ContainedTriggerDialog } },
			);

			const popup = screen.getByRole('dialog');
			const outsideBefore = screen.getByTestId('outside-before');
			const outsideAfter = screen.getByTestId('outside-after');

			await waitFor(() => {
				expect(popup.contains(document.activeElement)).toBe(true);
			});

			await user.keyboard('[Tab]');
			expect(popup.contains(document.activeElement)).toBe(true);

			await user.keyboard('[Tab]');
			expect(popup.contains(document.activeElement)).toBe(true);

			await user.keyboard('[ShiftLeft>][Tab][/ShiftLeft]');
			expect(popup.contains(document.activeElement)).toBe(true);

			expect(outsideBefore).not.toHaveFocus();
			expect(outsideAfter).not.toHaveFocus();
		},
	);

	it.skipIf(isJSDOM)(
		'returns focus into the dialog when a close confirmation opened by an outside press closes',
		async () => {
			const { user } = await render(svelte`
				<script lang="ts">
					let open = $state(false);
					let confirmationOpen = $state(false);
					let value = $state('');
				</script>
				<Dialog.Root
					{open}
					onOpenChange={(nextOpen, eventDetails) => {
						if (!nextOpen && value) {
							eventDetails.cancel();
							confirmationOpen = true;
							return;
						}
						open = nextOpen;
					}}
				>
					<Dialog.Trigger data-testid="trigger">Tweet</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Backdrop data-testid="backdrop" />
						<Dialog.Popup>
							<textarea data-testid="textarea" bind:value></textarea>
						</Dialog.Popup>
					</Dialog.Portal>
					<AlertDialog.Root open={confirmationOpen} onOpenChange={(next) => (confirmationOpen = next)}>
						<AlertDialog.Portal>
							<AlertDialog.Popup>
								<AlertDialog.Close data-testid="go-back">Go back</AlertDialog.Close>
							</AlertDialog.Popup>
						</AlertDialog.Portal>
					</AlertDialog.Root>
				</Dialog.Root>
			`);

			await user.click(screen.getByTestId('trigger'));
			await screen.findByRole('dialog');

			const textarea = screen.getByTestId('textarea');
			await user.click(textarea);
			await user.keyboard('x');
			expect(textarea).toHaveFocus();

			// Pressing the backdrop moves focus to the body before the close is
			// canceled and the confirmation dialog opens.
			await user.click(screen.getByTestId('backdrop'));

			const goBack = await screen.findByTestId('go-back');
			await waitFor(() => {
				expect(goBack).toHaveFocus();
			});

			await user.keyboard('[Enter]');

			await waitFor(() => {
				expect(screen.queryByTestId('go-back')).toBe(null);
			});
			await waitFor(() => {
				expect(textarea).toHaveFocus();
			});
		},
	);

	it.skipIf(isJSDOM)(
		'does not leak a non-modal popup field into an unrelated dialog return focus',
		async () => {
			const { user } = await render(svelte`
				<script lang="ts">let confirmationOpen = $state(false);</script>
				<!-- Clicking this non-focusable surface blurs the field to the body and
					opens the confirmation while the body is focused. -->
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<div data-testid="surface" onclick={() => (confirmationOpen = true)} style="width: 100px; height: 100px">
					surface
				</div>

				<!-- A non-modal dialog held open (controlled, no onOpenChange). Its field blurs to the
					body on the outside press, but because it is non-modal it must not feed the shared
					focus stack. -->
				<Dialog.Root open modal={false}>
					<Dialog.Portal>
						<Dialog.Popup>
							<textarea data-testid="nonmodal-field"></textarea>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>

				<AlertDialog.Root open={confirmationOpen} onOpenChange={(next) => (confirmationOpen = next)}>
					<AlertDialog.Portal>
						<AlertDialog.Popup>
							<AlertDialog.Close data-testid="go-back">Go back</AlertDialog.Close>
						</AlertDialog.Popup>
					</AlertDialog.Portal>
				</AlertDialog.Root>
			`);

			const field = screen.getByTestId('nonmodal-field');
			await user.click(field);
			expect(field).toHaveFocus();

			// Blur the field to the body and open the confirmation while it is focused.
			await user.click(screen.getByTestId('surface'));

			const goBack = await screen.findByTestId('go-back');
			await waitFor(() => {
				expect(goBack).toHaveFocus();
			});

			await user.keyboard('[Enter]');

			await waitFor(() => {
				expect(screen.queryByTestId('go-back')).toBe(null);
			});

			// The modal gate keeps the non-modal field out of the shared stack, so the
			// confirmation must not restore focus into the unrelated dialog.
			await flushMicrotasks();
			expect(field).not.toHaveFocus();
		},
	);
});

// The viewport takes its overflow from <html>, falling back to <body> when <html> doesn't
// establish its own scroll container. Whichever one propagates decides if the user can scroll.
function isPageLocked() {
	const html = document.documentElement;
	const { overflow, overflowX, overflowY } = getComputedStyle(html);
	const htmlScrolls = /auto|scroll|overlay|hidden|clip/.test(overflow + overflowY + overflowX);
	return /hidden|clip/.test(getComputedStyle(htmlScrolls ? html : document.body).overflowY);
}

// When <html> is the viewport scroller, Base UI hides its overflow to lock the page. An external
// <body> lock never touches <html>, so this distinguishes a lock Base UI applied itself from one
// it is still waiting to take over.
function hasOwnScrollLock(doc: Document) {
	return doc.documentElement.style.overflowX === 'hidden';
}
