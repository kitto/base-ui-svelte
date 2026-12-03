// Ported from mui/base-ui packages/react/src/popover/popup/PopoverPopupTransitionState.test.tsx @ v1.9.0
import { describe, expect, it, vi } from 'vitest';
import type { PopoverPopupState } from '../../../src/popover/types.js';
import { createRenderer, isJSDOM, screen, svelte, waitFor } from '../../utils/index.js';

type PopupState = Pick<PopoverPopupState, 'open' | 'transitionStatus'>;

describe.skipIf(isJSDOM)('Popover popup transition state', () => {
	const { render } = createRenderer();

	it('starts each opening once when the popup is kept mounted', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
		const states: PopupState[] = [];
		function onState(state: PopupState) {
			const previous = states[states.length - 1];
			if (previous?.open !== state.open || previous?.transitionStatus !== state.transitionStatus) {
				states.push(state);
			}
		}
		const completed = vi.fn();

		// Svelte: React's `TrackedPopup` is the render snippet. Its `{@const}` re-runs when the state
		// changes, which is when React's layout effect runs. `data-enter` is the input transition
		// components such as Material UI Grow use.
		const { user } = await render(
			svelte`
				<script lang="ts">let { onState, completed } = $props();</script>
				{@html '<style>.transition-state-popup { opacity: 0; transition: opacity 10s linear; } .transition-state-popup[data-enter] { opacity: 1; }</style>'}
				<Popover.Root onOpenChangeComplete={completed}>
					<Popover.Trigger>Toggle</Popover.Trigger>
					<Popover.Portal keepMounted>
						<Popover.Positioner>
							<Popover.Popup class="transition-state-popup">
								{#snippet render({ children, ...props }, state)}
									{@const tracked = onState({ open: state.open, transitionStatus: state.transitionStatus })}
									<div
										{...props}
										data-tracked={tracked}
										data-enter={(state.open && state.transitionStatus !== 'starting') || undefined}
									>
										{@render children?.()}
									</div>
								{/snippet}
								Content
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			`,
			{ props: { onState, completed } },
		);
		const trigger = screen.getByRole('button', { name: 'Toggle' });

		// The transition lasts longer than any phase of the test, so it cannot end before it is
		// observed on a busy runner. Each phase is finished explicitly instead of waited out.
		async function finishPhase(element: HTMLElement) {
			await waitFor(() => expect(element.getAnimations().length).toBeGreaterThan(0));
			expect(completed).not.toHaveBeenCalled();
			element.getAnimations().forEach((animation) => animation.finish());
		}

		async function openPopover() {
			states.length = 0;
			completed.mockClear();
			await user.click(trigger);
			const popup = await screen.findByRole('dialog');
			await finishPhase(popup);
			await waitFor(() => expect(completed).toHaveBeenCalledExactlyOnceWith(true));
			expect(states.filter((state) => state.open)).toEqual([
				{ open: true, transitionStatus: 'starting' },
				{ open: true, transitionStatus: undefined },
			]);
			return popup;
		}

		async function closePopover(popup: HTMLElement) {
			completed.mockClear();
			await user.keyboard('{Escape}');
			await finishPhase(popup);
			await waitFor(() => expect(completed).toHaveBeenCalledExactlyOnceWith(false));
			// `keepMounted` retains the element, so the next opening reuses it.
			expect(popup.isConnected).toBe(true);
		}

		const popup = await openPopover();
		await closePopover(popup);
		expect(await openPopover()).toBe(popup);
	});
});
