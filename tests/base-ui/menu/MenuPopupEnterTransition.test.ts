// Ported from mui/base-ui packages/react/src/menu/popup/MenuPopupEnterTransition.test.tsx @ v1.9.0
import { expect, afterEach, describe, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { AnimationFrame } from '../../../src/base/utils/useAnimationFrame.js';
import { Timeout } from '../../../src/base/utils/useTimeout.js';
import { act, createRenderer, isJSDOM, screen, svelte, waitFor } from '../../utils/index.js';

const activeTrackers: Array<{ stop(): void }> = [];
const activeTimeouts: Timeout[] = [];

/**
 * Records whether `selector` ever matches an element. Polls per frame because the tracked
 * attributes may be present for only a single frame. Uses the managed `AnimationFrame` scheduler
 * so the loop cannot outlive its test: `stop()` cancels the pending frame, and every tracker is
 * also stopped in `afterEach` in case a test fails before reaching `stop()`.
 */
function trackSelector(selector: string) {
	let seen = false;
	let frame: number;

	function sample() {
		if (document.querySelector(selector)) {
			seen = true;
		}
		frame = AnimationFrame.request(sample);
	}
	frame = AnimationFrame.request(sample);

	const tracker = {
		seen: () => seen,
		stop() {
			AnimationFrame.cancel(frame);
		},
	};
	activeTrackers.push(tracker);
	return tracker;
}

/**
 * Records whether an element ever carries `[data-starting-style]`, which is what drives the enter
 * transition.
 */
function trackStartingStyle(testId: string) {
	return trackSelector(`[data-testid="${testId}"][data-starting-style]`);
}

/**
 * Waits using the managed timeout scheduler instead of a raw global timer, so an interrupted test
 * cannot leak a pending callback into a later one: every timeout is cleared in `afterEach`.
 */
async function waitMs(ms: number) {
	const timeout = Timeout.create();
	activeTimeouts.push(timeout);
	await act(async () => {
		await new Promise<void>((resolve) => {
			timeout.start(ms, resolve);
		});
	});
}

/**
 * The menus in this file differ only in these props: the Root's and Portal's props, the
 * SubmenuRoot's props, and whether the plain item, the submenu and its popup render.
 */
const TestMenu = svelte`
	<script lang="ts">
		let {
			rootProps = {},
			portalProps = {},
			submenuProps = {},
			showItem = true,
			showSubmenu = true,
			showPopup = true,
			css = '',
		} = $props();
	</script>
	{#if css}{@html '<style>' + css + '</style>'}{/if}
	<Menu.Root {...rootProps}>
		<Menu.Trigger>Trigger</Menu.Trigger>
		<Menu.Portal {...portalProps}>
			<Menu.Positioner>
				<Menu.Popup data-testid="menu-popup">
					{#if showItem}<Menu.Item>Item</Menu.Item>{/if}
					{#if showSubmenu}
						<Menu.SubmenuRoot {...submenuProps}>
							<Menu.SubmenuTrigger>Submenu</Menu.SubmenuTrigger>
							{#if showPopup}
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup data-testid="submenu-popup">
											<Menu.Item>Sub item</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							{/if}
						</Menu.SubmenuRoot>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
`;

describe.skipIf(isJSDOM)('Menu enter transition', () => {
	const { render } = createRenderer();

	afterEach(() => {
		activeTrackers.splice(0).forEach((tracker) => tracker.stop());
		activeTimeouts.splice(0).forEach((timeout) => timeout.clear());
	});

	async function openWithKeyboard() {
		const trigger = screen.getByRole('button', { name: 'Trigger' });
		await act(async () => {
			trigger.focus();
		});
		await userEvent.keyboard('[Enter]');
	}

	it('plays the enter transition for a submenu that is open when its parent opens', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle('submenu-popup');

		await render(TestMenu, { props: { submenuProps: { defaultOpen: true } } });

		await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		await waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it('plays the enter transition for a controlled-open submenu when its parent opens', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle('submenu-popup');

		await render(TestMenu, { props: { submenuProps: { open: true } } });

		await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		await waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it('does not play the enter transition for a menu that is open on the first render', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const menuTracker = trackStartingStyle('menu-popup');

		await render(TestMenu, { props: { rootProps: { defaultOpen: true }, showSubmenu: false } });

		await waitFor(() => {
			expect(screen.queryByTestId('menu-popup')).not.toBe(null);
		});

		await waitMs(100);

		expect(menuTracker.seen()).toBe(false);
	});

	it('does not play the enter transition for a submenu inside a menu that is open on the first render', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const menuTracker = trackStartingStyle('menu-popup');
		const submenuTracker = trackStartingStyle('submenu-popup');

		await render(TestMenu, {
			props: { rootProps: { defaultOpen: true }, submenuProps: { defaultOpen: true } },
		});

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});

		await waitMs(100);

		expect(menuTracker.seen()).toBe(false);
		expect(submenuTracker.seen()).toBe(false);
	});

	it('does not play the enter transition for a submenu when the parent popup is kept mounted', async () => {
		// Known limitation: with a `keepMounted` parent the submenu subtree exists from page load, so
		// its mount cannot be tied to the parent's reveal and the submenu appears without a
		// transition when the parent opens. This test pins the current behavior; a fix needs a
		// visibility-based signal in the shared transition machinery.
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle('submenu-popup');

		await render(TestMenu, {
			props: { portalProps: { keepMounted: true }, submenuProps: { defaultOpen: true } },
		});

		await userEvent.click(screen.getByRole('button', { name: 'Trigger' }));

		await waitFor(() => {
			expect(screen.getByTestId('menu-popup')).toBeVisible();
		});

		await waitMs(100);

		expect(submenuTracker.seen()).toBe(false);
	});

	it('plays the enter transition for a submenu opened by the user', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle('submenu-popup');

		await render(TestMenu, { props: { rootProps: { defaultOpen: true }, showItem: false } });

		await userEvent.click(screen.getByRole('menuitem', { name: 'Submenu' }));

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		await waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it('plays the enter transition for a submenu whose parent opened instantly', async () => {
		// `data-instant` is a styling hint: suppressing the enter transition is the consumer's
		// choice, not the framework's. A consumer without `[data-instant]` CSS gets the parent's
		// enter transition on a keyboard open, so the submenu must go through `'starting'` alongside
		// it; skipping the phase would re-create the detached-panel artifact for keyboard users.
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle('submenu-popup');

		await render(TestMenu, { props: { submenuProps: { defaultOpen: true } } });

		await openWithKeyboard();

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		await waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it('marks an initially open submenu as instant when its parent opened instantly', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const submenuInstantTracker = trackSelector(
			'[data-testid="submenu-popup"][data-instant="click"]',
		);

		await render(TestMenu, { props: { submenuProps: { defaultOpen: true } } });

		await openWithKeyboard();

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		expect(screen.getByTestId('menu-popup')).toHaveAttribute('data-instant', 'click');
		// The submenu carries the inherited value during its enter frames only: it is cleared once
		// the initial reveal settles, so it cannot suppress later transitions.
		await waitFor(() => {
			expect(submenuInstantTracker.seen()).toBe(true);
		});
		await waitFor(() => {
			expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
		});
	});

	it('clears the inherited instant type after the initial open', async () => {
		// The inherited `instantType` must not outlive the initial reveal: controlled `open` flips
		// bypass `setOpen`, so a value that stuck around would render `[data-instant]` on every
		// subsequent open and suppress transitions that should play.
		const { setProps } = await render(TestMenu, { props: { submenuProps: { open: true } } });

		await openWithKeyboard();

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		await waitFor(() => {
			expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
		});

		await setProps({ submenuProps: { open: false } });
		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).toBe(null);
		});

		await setProps({ submenuProps: { open: true } });
		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
	});

	it('clears the inherited instant type when a controlled close interrupts the entry', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		// The transition keeps the animations-finished cleanup pending long enough for the controlled
		// close to interrupt it; there is no ending style, so closing unmounts without delay.
		const css = `
			[data-testid='submenu-popup'] {
				opacity: 1;
				transition: opacity 300ms linear;
			}
			[data-testid='submenu-popup'][data-starting-style] {
				opacity: 0;
			}
		`;
		const { setProps } = await render(TestMenu, {
			props: { submenuProps: { open: true }, css },
		});

		await openWithKeyboard();

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});

		// Close before the 300ms enter transition finishes, then reopen.
		await setProps({ submenuProps: { open: false } });
		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).toBe(null);
		});

		await setProps({ submenuProps: { open: true } });
		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
	});

	it('clears the inherited instant type when the popup is not initially rendered', async () => {
		// With the popup subtree omitted at mount (e.g. suspended or waiting on data), there is no
		// element for the animations-finished callback to watch, and a ref assignment alone never
		// reruns the clearing effect. The seed must still be cleared, so a popup rendered after the
		// reveal settles does not carry a stale `[data-instant]`.
		const { setProps } = await render(TestMenu, {
			props: { submenuProps: { defaultOpen: true }, showPopup: false },
		});

		await openWithKeyboard();

		await waitFor(() => {
			expect(screen.getByTestId('menu-popup')).toHaveAttribute('data-instant', 'click');
		});
		// Give the reveal time to settle while the submenu popup is absent.
		await waitMs(100);

		await setProps({ showPopup: true });
		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
	});

	it('does not mark a closed submenu as instant when it is later opened programmatically', async () => {
		// A submenu that mounts closed during the parent's enter transition must not inherit the
		// parent's `instantType`: a later programmatic open (controlled `open` flip) does not go
		// through `setOpen`, so a seeded value would never be cleared. `defaultOpen` is set alongside
		// the controlled prop to pin that the gate resolves the effective open state: the controlled
		// `open={false}` must win over `defaultOpen`.
		const { setProps } = await render(TestMenu, {
			props: { submenuProps: { open: false, defaultOpen: true } },
		});

		await openWithKeyboard();

		await waitFor(() => {
			expect(screen.queryByTestId('menu-popup')).not.toBe(null);
		});
		expect(screen.getByTestId('menu-popup')).toHaveAttribute('data-instant', 'click');

		await setProps({ submenuProps: { open: true, defaultOpen: true } });

		await waitFor(() => {
			expect(screen.queryByTestId('submenu-popup')).not.toBe(null);
		});
		expect(screen.getByTestId('submenu-popup')).not.toHaveAttribute('data-instant');
	});
});
