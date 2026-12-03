// Ported from mui/base-ui packages/react/test/popupConformanceTests.tsx @ v1.9.0
//
// Svelte shape: `createComponent` is a component that takes `{ root, trigger, portal, popup }` prop
// bags and spreads each on its part. React's `rerender(prepareComponent(...))` becomes `setProps`
// with the prepared bags. Fixtures that inject keyframes render through StyledHost.
import type { Component } from 'svelte';
import { expect, vi, describe, it, afterEach, beforeEach } from 'vitest';
import { REASONS } from '../../src/base/react/internals/reasons.js';
import {
	flushMicrotasks,
	isJSDOM,
	screen,
	waitFor,
	type BaseUIRenderResult,
	type createRenderer,
} from '../utils/index.js';
import { enterWithMouse } from '../utils/pointer.js';
import StyledHost from './StyledHost.svelte';

function randomStringValue() {
	return `s${Math.random().toString(36).slice(2)}`;
}

type User = BaseUIRenderResult<Record<string, unknown>>['user'];

export function popupConformanceTests(config: PopupTestConfig) {
	const {
		createComponent,
		triggerMouseAction,
		render,
		expectedPopupRole,
		expectedAriaHasPopupValue = expectedPopupRole,
		alwaysMounted,
		combobox = false,
		exitAnimation = true,
		openReason = triggerMouseAction === 'click' ? REASONS.triggerPress : REASONS.triggerHover,
	} = config;

	const prepareProps = (props: TestedComponentProps): TestedComponentProps => ({
		...props,
		trigger: {
			'data-testid': 'trigger',
			// Hover-opened popups open right away, so the tests don't depend on timers.
			...(triggerMouseAction === 'hover' ? { delay: 0 } : {}),
			...props.trigger,
		},
		popup: {
			'data-testid': 'popup',
			...props.popup,
		},
	});

	const renderPrepared = (props: TestedComponentProps) =>
		render(createComponent, { props: prepareProps(props) as Record<string, unknown> });

	const openWithTrigger = async (user: User) => {
		const trigger = getTrigger();
		if (triggerMouseAction === 'click') {
			await user.click(trigger);
		} else {
			enterWithMouse(trigger);
			await flushMicrotasks();
		}
	};

	// Popups that stay mounted after opening are hidden instead of removed when they close.
	const expectPopupClosed = () => {
		if (alwaysMounted) {
			// oxlint-disable-next-line vitest/no-conditional-expect
			expect(getPopup()).toBeInaccessible();
		} else {
			// oxlint-disable-next-line vitest/no-conditional-expect
			expect(getPopup()).toBe(null);
		}
	};

	describe('Popup conformance', () => {
		describe('controlled mode', () => {
			it('opens the popup with the `open` prop', async () => {
				const { setProps } = await renderPrepared({ root: { open: false } });
				expect(getPopup()).toBe(null);

				await setProps(prepareProps({ root: { open: true } }));
				expect(getPopup()).not.toBe(null);
			});
		});

		describe('prop: defaultOpen', () => {
			it('opens initially and remains uncontrolled', async () => {
				const { user } = await renderPrepared({ root: { defaultOpen: true } });
				expect(getPopup()).toBeVisible();

				await user.keyboard('[Escape]');
				await waitFor(expectPopupClosed);
			});

			it('is ignored when `open={false}` is passed', async () => {
				await renderPrepared({ root: { defaultOpen: true, open: false } });
				expect(getPopup()).toBe(null);
			});

			// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. An
			// accessor whose setter does nothing binds it the way `bind:open={() => true, () => {}}`
			// does, so the parent's value holds, as Base UI keeps a controlled prop.
			it('is ignored when `open={true}` is passed, so Escape cannot close', async () => {
				const { user } = await renderPrepared({
					root: {
						defaultOpen: true,
						get open() {
							return true;
						},
						set open(_next: boolean) {},
					},
				});
				expect(getPopup()).toBeVisible();

				await user.keyboard('[Escape]');
				await flushMicrotasks();
				expect(getPopup()).toBeVisible();
			});
		});

		describe('prop: onOpenChange', () => {
			it('is called with the new open state and the change details', async () => {
				const handleOpenChange = vi.fn();
				const { user } = await renderPrepared({ root: { onOpenChange: handleOpenChange } });
				expect(handleOpenChange).not.toHaveBeenCalled();

				await openWithTrigger(user);
				await waitFor(() => {
					expect(handleOpenChange).toHaveBeenCalledTimes(1);
				});
				await waitFor(() => {
					expect(getPopup()).toBeVisible();
				});
				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					1,
					true,
					expect.objectContaining({ reason: openReason, trigger: getTrigger() }),
				);

				await user.keyboard('[Escape]');
				await waitFor(expectPopupClosed);
				expect(handleOpenChange).toHaveBeenCalledTimes(2);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					2,
					false,
					expect.objectContaining({ reason: REASONS.escapeKey }),
				);
			});

			it('keeps the popup closed when the open change is canceled', async () => {
				const handleOpenChange = vi.fn(
					(nextOpen: boolean, eventDetails: OpenChangeEventDetails) => {
						if (nextOpen) {
							eventDetails.cancel();
						}
					},
				);
				const { user } = await renderPrepared({ root: { onOpenChange: handleOpenChange } });

				await openWithTrigger(user);
				await waitFor(() => {
					expect(handleOpenChange).toHaveBeenCalledTimes(1);
				});
				await flushMicrotasks();

				// The open request was made, so a missing popup proves `cancel()` prevented it.
				expect(handleOpenChange).toHaveBeenCalledTimes(1);
				expect(handleOpenChange).toHaveBeenNthCalledWith(
					1,
					true,
					expect.objectContaining({ reason: openReason }),
				);
				expectPopupClosed();
				expect(getTrigger()).not.toHaveAttribute('data-popup-open');
			});
		});

		// oxlint-disable-next-line vitest/no-conditional-tests
		if (expectedPopupRole || triggerMouseAction === 'click') {
			describe('ARIA attributes', () => {
				// oxlint-disable-next-line vitest/no-conditional-tests
				if (expectedPopupRole) {
					it(`has the ${expectedPopupRole} role on the popup`, async () => {
						await renderPrepared({ root: { open: true } });
						expect(getPopup()).toHaveAttribute('role', expectedPopupRole);
					});
				}

				// oxlint-disable-next-line vitest/no-conditional-tests
				if (triggerMouseAction === 'click') {
					it('has the `aria-controls` attribute on the trigger', async () => {
						await renderPrepared({ root: { open: true } });
						const trigger = getTrigger();
						const popup = getPopup();
						expect(trigger).toHaveAttribute('aria-controls', popup?.id);
					});

					it('opens on trigger click and sets `aria-expanded` on the trigger', async () => {
						const { user } = await renderPrepared({});
						const trigger = getTrigger();
						expect(getPopup()).toBe(null);
						expect(trigger).toHaveAttribute('aria-expanded', 'false');
						await user.click(trigger);
						// A combobox popup is the listbox itself; other popups mark the open state.
						const [openAttribute, openValue] = combobox ? ['role', 'listbox'] : ['data-open', ''];
						await waitFor(() => {
							expect(getPopup()).toHaveAttribute(openAttribute!, openValue);
						});
						expect(trigger).toHaveAttribute('aria-expanded', 'true');
					});

					// oxlint-disable-next-line vitest/no-conditional-tests
					if (expectedAriaHasPopupValue) {
						it('has the `aria-haspopup` attribute on the trigger', async () => {
							const { setProps } = await renderPrepared({ root: { open: false } });
							expect(getTrigger()).toHaveAttribute('aria-haspopup', expectedAriaHasPopupValue);

							await setProps(prepareProps({ root: { open: true } }));
							expect(getTrigger()).toHaveAttribute('aria-haspopup', expectedAriaHasPopupValue);
						});
					}

					it('allows a custom `id` prop', async () => {
						await renderPrepared({ root: { open: true }, popup: { id: 'TestId' } });
						expect(getPopup()).toHaveAttribute('id', 'TestId');
						expect(getTrigger()).toHaveAttribute('aria-controls', 'TestId');
					});
				}
			});
		}

		describe.skipIf(isJSDOM)('prop: onOpenChangeComplete', () => {
			afterEach(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			it('is not called on mount when closed', async () => {
				const onOpenChangeComplete = vi.fn();
				await renderPrepared({ root: { onOpenChangeComplete } });

				expect(onOpenChangeComplete).not.toHaveBeenCalled();
			});

			it('is called on open when there is no enter animation', async () => {
				const onOpenChangeComplete = vi.fn();
				const { setProps } = await renderPrepared({ root: { open: false, onOpenChangeComplete } });

				await setProps(prepareProps({ root: { open: true, onOpenChangeComplete } }));
				await waitFor(() => {
					expect(onOpenChangeComplete).toHaveBeenCalled();
				});
				await flushMicrotasks();
				expect(onOpenChangeComplete.mock.calls).toEqual([[true]]);
			});

			it('is called on close when there is no exit animation', async () => {
				const onOpenChangeComplete = vi.fn();
				const { setProps } = await renderPrepared({ root: { open: true, onOpenChangeComplete } });

				await setProps(prepareProps({ root: { open: false, onOpenChangeComplete } }));
				await waitFor(expectPopupClosed);
				await waitFor(() => {
					expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
				});
				expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]]);
			});

			// oxlint-disable-next-line vitest/no-conditional-tests
			if (exitAnimation) {
				const animationName = `anim-${randomStringValue()}`;
				const className = `open-change-complete-${animationName}`;

				// Enter and exit use different keyframes: swapping the selector while keeping the
				// same animation name doesn't restart the animation.
				const css = `
					@keyframes ${animationName}-enter { from { opacity: 0; } }
					@keyframes ${animationName}-exit { to { opacity: 0; } }
					.${className}[data-open] { animation: ${animationName}-enter 200ms; }
					.${className}[data-ending-style] { animation: ${animationName}-exit 200ms; }
				`;

				const animatedProps = (open: boolean, onOpenChangeComplete: () => void) => ({
					css,
					Component: createComponent,
					componentProps: prepareProps({
						root: { open, onOpenChangeComplete },
						popup: { class: className },
					}),
				});

				const isAnimating = () =>
					getPopup()!
						.getAnimations()
						.some((animation) => animation.playState === 'running');

				it('is called on open once the enter animation finishes', async () => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
					const onOpenChangeComplete = vi.fn();
					const { setProps } = await render(StyledHost, {
						props: animatedProps(false, onOpenChangeComplete),
					});

					await setProps(animatedProps(true, onOpenChangeComplete));
					await waitFor(() => {
						expect(isAnimating()).toBe(true);
					});
					// Read synchronously after the check above: the animation is still running.
					expect(onOpenChangeComplete).not.toHaveBeenCalled();

					await waitFor(() => {
						expect(onOpenChangeComplete).toHaveBeenCalled();
					});
					expect(onOpenChangeComplete.mock.calls).toEqual([[true]]);
				});

				it('is called on close once the exit animation finishes', async () => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
					const onOpenChangeComplete = vi.fn();
					const { setProps } = await render(StyledHost, {
						props: animatedProps(true, onOpenChangeComplete),
					});
					await waitFor(() => {
						expect(onOpenChangeComplete).toHaveBeenCalled();
					});
					onOpenChangeComplete.mockClear();

					await setProps(animatedProps(false, onOpenChangeComplete));
					await waitFor(() => {
						expect(getPopup()).toHaveAttribute('data-ending-style');
					});
					await waitFor(() => {
						expect(isAnimating()).toBe(true);
					});
					expect(onOpenChangeComplete).not.toHaveBeenCalled();

					await waitFor(expectPopupClosed);
					expect(onOpenChangeComplete.mock.calls).toEqual([[false]]);
				});
			}
		});

		describe('animations', () => {
			beforeEach(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			});

			afterEach(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			it.skipIf(isJSDOM)('removes the popup when there is no exit animation defined', async () => {
				const { setProps } = await renderPrepared({ root: { open: true } });

				await waitFor(() => {
					expect(getPopup()).not.toBe(null);
				});

				await setProps(prepareProps({ root: { open: false } }));
				await waitFor(expectPopupClosed);
			});

			it.skipIf(isJSDOM || !exitAnimation)(
				'hides the kept-mounted popup once the exit animation finishes',
				async () => {
					const animationName = `anim-${randomStringValue()}`;
					const css = `
						@keyframes ${animationName} { to { opacity: 0; } }
						.animation-test-popup-${animationName}[data-open] { opacity: 1; }
						.animation-test-popup-${animationName}[data-ending-style] { animation: ${animationName} 150ms; }
					`;

					const testProps = (open: boolean) => ({
						css,
						Component: createComponent,
						componentProps: prepareProps({
							root: { open },
							// Popups that stay mounted after opening don't accept `keepMounted`.
							portal: alwaysMounted ? {} : { keepMounted: true },
							popup: { class: `animation-test-popup-${animationName}` },
						}),
					});

					const { setProps } = await render(StyledHost, { props: testProps(true) });
					await setProps(testProps(false));

					// The popup stays visible while the exit animation runs...
					await waitFor(() => {
						expect(getPopup()).toHaveAttribute('data-ending-style');
					});
					expect(getPopup()!.getAnimations()).not.toHaveLength(0);
					expect(getPopup()).not.toBeInaccessible();

					// ...and is hidden once it finishes.
					await waitFor(() => {
						expect(getPopup()).toBeInaccessible();
					});
				},
			);
		});
	});
}

function getTrigger() {
	return screen.getByTestId('trigger');
}

function getPopup() {
	return screen.queryByTestId('popup');
}

export interface PopupTestConfig {
	/** A component taking `{ root, trigger, portal, popup }` prop bags to spread on its parts. */
	createComponent: Component<any>;
	/** How the popup is triggered. */
	triggerMouseAction: 'click' | 'hover';
	/** Render function returned from `createRenderer`. */
	render: ReturnType<typeof createRenderer>['render'];
	/** Expected `role` attribute of the popup element. */
	expectedPopupRole?: string;
	/** Expected `aria-haspopup` attribute of the trigger element. */
	expectedAriaHasPopupValue?: string;
	/** Set to `'only-after-open'` when the popup stays mounted (inaccessible) after it first closes. */
	alwaysMounted?: 'only-after-open';
	/** Whether the popup is a combobox. */
	combobox?: boolean;
	/**
	 * Whether the element receiving the `popup` props plays the enter and exit animations.
	 * @default true
	 */
	exitAnimation?: boolean;
	/**
	 * The `reason` passed to `onOpenChange` when the trigger opens the popup.
	 * @default 'trigger-press' for click triggers, 'trigger-hover' for hover triggers
	 */
	openReason?: string;
}

interface OpenChangeEventDetails {
	reason: string;
	cancel: () => void;
}

interface RootProps {
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean, eventDetails: OpenChangeEventDetails) => void;
	onOpenChangeComplete?: (open: boolean) => void;
}

interface TriggerProps {
	'data-testid'?: string;
	delay?: number;
}

interface PopupProps {
	class?: string;
	id?: string;
	'data-testid'?: string;
}

interface PortalProps {
	keepMounted?: boolean;
}

interface TestedComponentProps {
	root?: RootProps;
	popup?: PopupProps;
	trigger?: TriggerProps;
	portal?: PortalProps;
}
