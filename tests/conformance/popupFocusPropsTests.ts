// Ported from mui/base-ui packages/react/test/popupFocusPropsTests.tsx @ v1.9.0
//
// Svelte shape: `createComponent` is a component that takes `initialFocus`, `finalFocus` and a
// `children` snippet, spreads the focus props on the popup, and renders `children` followed by a
// control labeled "Close".
import type { Component } from 'svelte';
import { expect, vi, describe, it } from 'vitest';
import type { InteractionType } from '../../src/base/utils/useEnhancedClickHandler.js';
import {
	act,
	fireEvent,
	screen,
	waitFor,
	waitSingleFrame,
	type createRenderer,
} from '../utils/index.js';
import PopupFocusPropsHost from './PopupFocusPropsHost.svelte';

interface FocusTargets {
	/** An input rendered after the popup, outside of it. */
	outside: { current: HTMLInputElement | null };
	/** The second of two inputs rendered inside the popup. */
	inside: { current: HTMLInputElement | null };
}

type FocusPropValue =
	| boolean
	| { current: HTMLElement | null }
	| ((interactionType: InteractionType) => boolean | HTMLElement | null | void)
	| undefined;

type PopupFocusPropFactory = boolean | undefined | ((targets: FocusTargets) => FocusPropValue);

interface PopupFocusProps {
	initialFocus?: PopupFocusPropFactory;
	finalFocus?: PopupFocusPropFactory;
}

export interface PopupFocusPropsTestsConfig {
	render: ReturnType<typeof createRenderer>['render'];
	createComponent: Component<any>;
	/** @default true */
	initialFocus?: boolean;
	/** @default 'button' */
	triggerRole?: 'button' | 'combobox';
	/** @default false */
	alwaysMounted?: boolean;
	/** @default 'mouse' */
	mouseCloseType?: InteractionType;
}

export function popupFocusPropsTests(config: PopupFocusPropsTestsConfig) {
	const {
		render,
		createComponent,
		initialFocus: testInitialFocus = true,
		triggerRole = 'button',
		alwaysMounted = false,
		mouseCloseType = 'mouse',
	} = config;

	function renderTest(props: { popupProps?: PopupFocusProps; withPopupInputs?: boolean } = {}) {
		return render(PopupFocusPropsHost, {
			props: { Popup: createComponent, ...props },
		});
	}

	const getTrigger = () =>
		triggerRole === 'combobox'
			? screen.getByRole('combobox')
			: screen.getByRole('button', { name: 'Open' });

	function expectClosed() {
		if (alwaysMounted) {
			// oxlint-disable-next-line vitest/no-conditional-expect
			expect(screen.getByText('Close')).toBeInaccessible();
		} else {
			// oxlint-disable-next-line vitest/no-conditional-expect
			expect(screen.queryByText('Close')).toBe(null);
		}
	}

	async function findClickableClose() {
		const close = await screen.findByText('Close');
		// Positioners ignore pointer events until they have been positioned.
		await waitFor(() => {
			expect(getComputedStyle(close).pointerEvents).not.toBe('none');
		});
		return close;
	}

	type User = Awaited<ReturnType<typeof renderTest>>['user'];

	async function closeWithPointer(user: User) {
		await user.click(await findClickableClose());
	}

	// oxlint-disable-next-line vitest/no-conditional-tests
	if (testInitialFocus) {
		describe('prop: initialFocus', () => {
			it('focuses the first focusable element by default', async () => {
				const { user } = await renderTest({ withPopupInputs: true });

				await user.click(getTrigger());
				await waitFor(() => {
					expect(screen.getByTestId('inside-1')).toHaveFocus();
				});
			});

			it('focuses the element of a ref', async () => {
				const { user } = await renderTest({
					withPopupInputs: true,
					popupProps: { initialFocus: ({ inside }) => inside },
				});

				await user.click(getTrigger());
				await waitFor(() => {
					expect(screen.getByTestId('inside-2')).toHaveFocus();
				});
			});

			it.each([
				{
					name: 'an element',
					returns: ({ inside }: FocusTargets) => inside.current,
					focused: 'inside-2',
				},
				// `true` and `null` keep the default target, so the spy proves the function was consulted.
				{ name: 'true', returns: () => true, focused: 'inside-1' },
				{ name: 'null', returns: () => null, focused: 'inside-1' },
			])(
				'focuses the right element when a function returns $name',
				async ({ returns, focused }) => {
					const initialFocusSpy = vi.fn();
					const { user } = await renderTest({
						withPopupInputs: true,
						popupProps: {
							initialFocus: (targets) => (openType: InteractionType) => {
								initialFocusSpy(openType);
								return returns(targets);
							},
						},
					});

					await user.click(getTrigger());
					await waitFor(() => {
						expect(screen.getByTestId(focused)).toHaveFocus();
					});
					expect(initialFocusSpy).toHaveBeenCalledTimes(1);
				},
			);

			it('does not move focus when `false`', async () => {
				const { user } = await renderTest({
					withPopupInputs: true,
					popupProps: { initialFocus: false },
				});

				const trigger = getTrigger();
				await user.click(trigger);
				await screen.findByText('Close');
				await act(() => waitSingleFrame());

				expect(trigger).toHaveFocus();
			});

			it('passes the interaction type to a function, and does nothing when it returns undefined', async () => {
				const initialFocusSpy = vi.fn();

				const { user } = await renderTest({
					withPopupInputs: true,
					popupProps: {
						initialFocus:
							({ inside }) =>
							(openType: InteractionType) => {
								initialFocusSpy(openType);
								return openType === 'keyboard' ? inside.current : undefined;
							},
					},
				});

				const trigger = getTrigger();

				await user.click(trigger);
				await waitFor(() => {
					expect(initialFocusSpy).toHaveBeenLastCalledWith('mouse');
				});
				expect(trigger).toHaveFocus();

				await user.keyboard('[Escape]');
				await waitFor(() => {
					expectClosed();
				});

				await act(async () => trigger.focus());
				await user.keyboard('[Enter]');
				await waitFor(() => {
					expect(screen.getByTestId('inside-2')).toHaveFocus();
				});
				expect(initialFocusSpy).toHaveBeenLastCalledWith('keyboard');

				await user.keyboard('[Escape]');
				await waitFor(() => {
					expectClosed();
				});

				fireEvent.pointerDown(trigger, { pointerType: 'touch' });
				fireEvent.click(trigger, { detail: 1 });
				await waitFor(() => {
					expect(initialFocusSpy).toHaveBeenLastCalledWith('touch');
				});
				expect(initialFocusSpy).toHaveBeenCalledTimes(3);
			});

			it('is not called again when the popup closes', async () => {
				const initialFocusSpy = vi.fn();

				const { user } = await renderTest({
					withPopupInputs: true,
					popupProps: {
						initialFocus:
							({ inside }) =>
							() => {
								initialFocusSpy();
								return inside.current;
							},
					},
				});

				await user.click(getTrigger());
				await waitFor(() => {
					expect(screen.getByTestId('inside-2')).toHaveFocus();
				});
				expect(initialFocusSpy).toHaveBeenCalledTimes(1);

				await closeWithPointer(user);
				await waitFor(() => {
					expect(getTrigger()).toHaveFocus();
				});
				expect(initialFocusSpy).toHaveBeenCalledTimes(1);
			});
		});
	}

	describe('prop: finalFocus', () => {
		it('focuses the trigger by default', async () => {
			const { user } = await renderTest();

			await user.click(getTrigger());
			await closeWithPointer(user);

			await waitFor(() => {
				expect(getTrigger()).toHaveFocus();
			});
		});

		it('focuses the element of a ref', async () => {
			const { user } = await renderTest({ popupProps: { finalFocus: ({ outside }) => outside } });

			await user.click(getTrigger());
			await closeWithPointer(user);

			await waitFor(() => {
				expect(screen.getByTestId('outside-target')).toHaveFocus();
			});
		});

		it.each([
			{
				name: 'an element',
				returns: ({ outside }: FocusTargets) => outside.current,
				getFocused: () => screen.getByTestId('outside-target'),
			},
			// `true` and `null` keep the default target, so the spy proves the function was consulted.
			{ name: 'true', returns: () => true, getFocused: getTrigger },
			{ name: 'null', returns: () => null, getFocused: getTrigger },
		])(
			'focuses the right element when a function returns $name',
			async ({ returns, getFocused }) => {
				const finalFocusSpy = vi.fn();
				const { user } = await renderTest({
					popupProps: {
						finalFocus: (targets) => (closeType: InteractionType) => {
							finalFocusSpy(closeType);
							return returns(targets);
						},
					},
				});

				await user.click(getTrigger());
				await closeWithPointer(user);

				await waitFor(() => {
					expect(getFocused()).toHaveFocus();
				});
				expect(finalFocusSpy).toHaveBeenCalledTimes(1);
			},
		);

		it('does not move focus when `false`', async () => {
			const { user } = await renderTest({ popupProps: { finalFocus: false } });

			await user.click(getTrigger());
			await closeWithPointer(user);
			await waitFor(() => {
				expectClosed();
			});
			await act(() => waitSingleFrame());

			expect(getTrigger()).not.toHaveFocus();
			// oxlint-disable-next-line vitest/no-conditional-tests
			if (!alwaysMounted) {
				// The focused close control was removed, so focus falls back to the body.
				// oxlint-disable-next-line vitest/no-conditional-expect
				expect(document.body).toHaveFocus();
			}
		});

		it('passes the close type to a function', async () => {
			const finalFocusSpy = vi.fn();

			const { user } = await renderTest({
				popupProps: {
					finalFocus:
						({ outside }) =>
						(closeType: InteractionType) => {
							finalFocusSpy(closeType);
							return closeType === 'keyboard' ? outside.current : true;
						},
				},
			});

			const trigger = getTrigger();

			await user.click(trigger);
			// user-event's synthetic clicks carry no pointer type, so the mouse press is dispatched
			// directly.
			const close = await findClickableClose();
			fireEvent.pointerDown(close, { pointerType: 'mouse' });
			fireEvent.click(close, { detail: 1 });
			await waitFor(() => {
				expectClosed();
			});
			await waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			expect(finalFocusSpy).toHaveBeenNthCalledWith(1, mouseCloseType);

			await user.click(trigger);
			await screen.findByText('Close');
			await act(() => waitSingleFrame());
			await user.keyboard('[Escape]');
			await waitFor(() => {
				expect(screen.getByTestId('outside-target')).toHaveFocus();
			});
			expect(finalFocusSpy).toHaveBeenNthCalledWith(2, 'keyboard');
			expect(finalFocusSpy).toHaveBeenCalledTimes(2);
		});
	});
}
