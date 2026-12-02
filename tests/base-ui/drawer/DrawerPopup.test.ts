// Ported from mui/base-ui packages/react/src/drawer/popup/DrawerPopup.test.tsx @ v1.9.0
import { describe, expect, it, vi } from 'vitest';
import { Drawer } from '../../../src/index.js';
import { act, fireEvent, screen, waitFor } from '../../utils/index.js';
import { createRenderer, describeConformance, isJSDOM, svelte } from '../../utils/index.js';

function setHeight(element: HTMLElement | null, getValue: () => number) {
	if (element) {
		Object.defineProperty(element, 'offsetHeight', { configurable: true, get: getValue });
	}
}

const PopupHeightProbe = svelte`
	<script lang="ts">
			import { useDrawerRootContext } from '../../../src/base/react/drawer/root/DrawerRootContext.svelte.js';
				const drawerRootContext = useDrawerRootContext();
		const { onNestedFrontmostHeightChange } = drawerRootContext;
		const popupHeight = $derived(drawerRootContext.popupHeight);
	</script>
	<output data-testid="popup-height">
		{popupHeight}
	</output>
	<button onclick={() => onNestedFrontmostHeightChange(200)}>Report nested height</button>
`;

describe('<Drawer.Popup />', () => {
	const { render } = createRenderer();

	describeConformance(Drawer.Popup, () => ({
		refInstanceof: window.HTMLDivElement,
		render,
		wrapper: svelte`
    	<script lang="ts">let { Part, partProps, ref = $bindable() } = $props();</script>
    	<Drawer.Root open>
    		<Drawer.Portal>
    			<Drawer.Viewport>
    				<Part {...partProps} bind:ref />
    			</Drawer.Viewport>
    		</Drawer.Portal>
    	</Drawer.Root>
    `,
	}));

	it('warns in development when not rendered within a viewport', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

		await render(
			svelte`
      	<Drawer.Root open>
      		<Drawer.Portal>
      			<Drawer.Popup>Drawer</Drawer.Popup>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
		);

		await waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith(
				expect.stringContaining(
					'Base UI: <Drawer.Popup> expected to be rendered within <Drawer.Viewport>.',
				),
			);
		});

		consoleErrorSpy.mockRestore();
	});

	it('warns without relying on React owner-stack support', async () => {
		const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		// PORT: Svelte has no owner stack, so there is nothing to stub.
		const ownerStackSpy: { mockRestore(): void } | null = null;

		try {
			await render(
				svelte`
        	<Drawer.Root open>
        		<Drawer.Portal>
        			<Drawer.Popup>Drawer</Drawer.Popup>
        		</Drawer.Portal>
        	</Drawer.Root>
        `,
			);

			await waitFor(() => {
				expect(consoleErrorSpy).toHaveBeenCalledWith(
					'Base UI: <Drawer.Popup> expected to be rendered within <Drawer.Viewport>. ' +
						'Omitting the viewport disables drawer swipe handling and touch scroll locking. ' +
						'Wrap <Drawer.Popup> in <Drawer.Viewport>.',
				);
			});
		} finally {
			ownerStackSpy?.mockRestore();
			consoleErrorSpy.mockRestore();
		}
	});

	it('defaults initial focus to the popup element', async () => {
		await render(
			svelte`
      	<div>
      		<input />
      		<Drawer.Root modal={false}>
      			<Drawer.Trigger>Open</Drawer.Trigger>
      			<Drawer.Portal>
      				<Drawer.Viewport>
      					<Drawer.Popup data-testid="popup">
      						<input data-testid="popup-input" />
      					</Drawer.Popup>
      				</Drawer.Viewport>
      			</Drawer.Portal>
      		</Drawer.Root>
      	</div>
      `,
		);

		await act(async () => {
			screen.getByRole('button', { name: 'Open' }).click();
		});

		await waitFor(() => {
			expect(screen.getByTestId('popup')).toHaveFocus();
		});
		expect(screen.getByTestId('popup-input')).not.toHaveFocus();
	});

	it('leaves focus on the trigger when initial focus is disabled', async () => {
		const { user } = await render(
			svelte`
      	<Drawer.Root modal={false}>
      		<Drawer.Trigger>Open</Drawer.Trigger>
      		<Drawer.Portal>
      			<Drawer.Viewport>
      				<Drawer.Popup initialFocus={false}>Drawer</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
		);

		const trigger = screen.getByRole('button', { name: 'Open' });
		await user.click(trigger);

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toBeVisible();
		});
		expect(trigger).toHaveFocus();
	});

	// DIVERGENCE: React bubbles the popup's keydown through the portal to the wrapping div. Svelte events
	// follow the DOM, so the div never sees a key from the portaled popup, stopped or not.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('stops composite navigation keys from escaping the popup', async () => {
		const handleKeyDown = vi.fn();
		await render(
			svelte`
      	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { handleKeyDown } = $props(); </script>
      	<div onkeydown={handleKeyDown}>
      		<Drawer.Root open modal={false}>
      			<Drawer.Portal>
      				<Drawer.Viewport>
      					<Drawer.Popup>
      						<input aria-label="Field" />
      					</Drawer.Popup>
      				</Drawer.Viewport>
      			</Drawer.Portal>
      		</Drawer.Root>
      	</div>
      `,
			{ props: { handleKeyDown } },
		);

		const field = screen.getByRole('textbox', { name: 'Field' });
		field.focus();
		fireEvent.keyDown(field, { key: 'ArrowDown' });
		expect(handleKeyDown).not.toHaveBeenCalled();

		fireEvent.keyDown(field, { key: 'a' });
		expect(handleKeyDown).toHaveBeenCalled();
	});

	it('applies a negative snap point offset to upward drawers', async () => {
		await render(
			svelte`
      	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { setHeight } = $props(); </script>
      	<Drawer.Root defaultSnapPoint="100px" open modal={false} snapPoints={['100px', '300px']} swipeDirection="up">
      		<Drawer.Portal>
      			<Drawer.Viewport {@attach (node) => { ((element) => setHeight(element, () => 400))(node); return () => ((element) => setHeight(element, () => 400))(null); }}>
      				<Drawer.Popup data-testid="popup" {@attach (node) => { ((element) => setHeight(element, () => 300))(node); return () => ((element) => setHeight(element, () => 300))(null); }}>Drawer</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
			{ props: { setHeight } },
		);

		await waitFor(() => {
			expect(screen.getByTestId('popup').style.getPropertyValue('--drawer-snap-point-offset')).toBe(
				'-200px',
			);
		});
		expect(screen.getByTestId('popup')).toHaveAttribute('data-swipe-direction', 'up');
	});

	it('keeps the last measured popup height while nested content stretches it', async () => {
		const resizeCallbacks: ResizeObserverCallback[] = [];
		const OriginalResizeObserver = globalThis.ResizeObserver;
		let popupHeight = 100;

		globalThis.ResizeObserver = class ResizeObserverStub {
			constructor(callback: ResizeObserverCallback) {
				resizeCallbacks.push(callback);
			}

			observe() {}
			unobserve() {}
			disconnect() {}
		};

		try {
			const { user } = await render(
				svelte`
        	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { setHeight, popupHeight, PopupHeightProbe } = $props(); </script>
        	<Drawer.Root open modal={false}>
        		<PopupHeightProbe />
        		<Drawer.Portal>
        			<Drawer.Viewport {@attach (node) => { ((element) => setHeight(element, () => 400))(node); return () => ((element) => setHeight(element, () => 400))(null); }}>
        				<Drawer.Popup {@attach (node) => { ((element) => setHeight(element, () => popupHeight))(node); return () => ((element) => setHeight(element, () => popupHeight))(null); }}>Drawer</Drawer.Popup>
        			</Drawer.Viewport>
        		</Drawer.Portal>
        	</Drawer.Root>
        `,
				{ props: { setHeight, popupHeight, PopupHeightProbe } },
			);

			await waitFor(() => {
				expect(screen.getByTestId('popup-height').textContent).toBe('100');
			});

			await user.click(screen.getByRole('button', { name: 'Report nested height' }));
			popupHeight = 150;
			await act(async () => {
				resizeCallbacks.forEach((callback) => callback([], {} as ResizeObserver));
			});

			expect(screen.getByTestId('popup-height').textContent).toBe('100');
		} finally {
			globalThis.ResizeObserver = OriginalResizeObserver;
		}
	});

	it('does not throw when a popup render function produces no element', async () => {
		// @ts-expect-error - exercise resilience to a custom render component returning null.
		const popup = svelte`
    	<Drawer.Popup render={() => null}>Drawer</Drawer.Popup>
    `;

		await expect(
			render(
				svelte`
        	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { popup } = $props(); </script>
        	<Drawer.Root open modal={false}>
        		<Drawer.Portal>
        			<Drawer.Viewport>
        				{popup}
        			</Drawer.Viewport>
        		</Drawer.Portal>
        	</Drawer.Root>
        `,
				{ props: { popup } },
			),
		).resolves.toBeDefined();
	});

	it('ignores a queued measurement after the popup unmounts', async () => {
		const resizeCallbacks: ResizeObserverCallback[] = [];
		const OriginalResizeObserver = globalThis.ResizeObserver;

		globalThis.ResizeObserver = class ResizeObserverStub {
			constructor(callback: ResizeObserverCallback) {
				resizeCallbacks.push(callback);
			}

			observe() {}
			unobserve() {}
			disconnect() {}
		};

		const TestCase = svelte`
    	<script lang="ts">
    		let { showPopup } = $props();
    	</script>
    	<Drawer.Root open modal={false}>
    		<Drawer.Portal>
    			<Drawer.Viewport>
    				{#if showPopup}
    					<Drawer.Popup data-testid="popup">Drawer</Drawer.Popup>
    				{/if}
    			</Drawer.Viewport>
    		</Drawer.Portal>
    	</Drawer.Root>
    `;

		try {
			const { setProps } = await render(TestCase, { props: { showPopup: true } });
			expect(screen.getByTestId('popup')).toBeVisible();
			const callbacks = resizeCallbacks.slice();

			await setProps({ showPopup: false });
			expect(screen.queryByTestId('popup')).toBe(null);

			await expect(
				act(async () => {
					callbacks.forEach((callback) => callback([], {} as ResizeObserver));
				}),
			).resolves.toBeUndefined();
		} finally {
			globalThis.ResizeObserver = OriginalResizeObserver;
		}
	});

	it.skipIf(isJSDOM)(
		'includes border size in frontmost height CSS variable for nested drawers',
		async () => {
			await render(
				svelte`
        	<Drawer.Root open>
        		<Drawer.Portal>
        			<Drawer.Viewport>
        				<Drawer.Popup data-testid="parent-popup">
        					<Drawer.Root open>
        						<Drawer.Portal>
        							<Drawer.Viewport>
        								<Drawer.Popup data-testid="child-popup" style={{
                          height: 100,
                          borderTop: '2px solid transparent',
                          borderBottom: '2px solid transparent',
                        }}>
        									<div style="height: 10px">Child drawer</div>
        								</Drawer.Popup>
        							</Drawer.Viewport>
        						</Drawer.Portal>
        					</Drawer.Root>
        				</Drawer.Popup>
        			</Drawer.Viewport>
        		</Drawer.Portal>
        	</Drawer.Root>
        `,
			);

			const parentPopup = screen.getByTestId('parent-popup');
			const childPopup = screen.getByTestId('child-popup');

			await waitFor(() => {
				expect(parentPopup.style.getPropertyValue('--drawer-frontmost-height')).toBe(
					`${childPopup.offsetHeight}px`,
				);
			});
			expect(childPopup.offsetHeight).toBeGreaterThan(childPopup.scrollHeight);
		},
	);

	// DIVERGENCE: Svelte has one effect phase. There is no passive effect for the reports to precede.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('reports nested presence and frontmost height before passive effects', async () => {
		let passiveEffectFlushed = false;
		let heightReportedBeforePassiveEffect: boolean | null = null;
		let presenceReportedBeforePassiveEffect: boolean | null = null;
		const patchedDrawerContexts = new WeakSet<object>();

		const PassiveEffectBoundary = svelte`
    	<script lang="ts">
    		let { passiveEffectFlushed, childOpen } = $props();
    		$effect(() => {
    		if (childOpen) {
    		passiveEffectFlushed = true;
    		}
    		}); /* PORT-TODO: effect deps [childOpen] */
    	</script>

    `;

		const ChildDrawerMethodProbe = svelte`
    	<script lang="ts">
			import { useDrawerRootContext } from '../../../src/base/react/drawer/root/DrawerRootContext.svelte.js';
    		    		let { patchedDrawerContexts, heightReportedBeforePassiveEffect, passiveEffectFlushed, presenceReportedBeforePassiveEffect } = $props();
    		const context = useDrawerRootContext();
    		if (!patchedDrawerContexts.has(context)) {
    		patchedDrawerContexts.add(context);
    		const notifyParentFrontmostHeight = context.notifyParentFrontmostHeight;
    		const notifyParentHasNestedDrawer = context.notifyParentHasNestedDrawer;
    		
    		context.notifyParentFrontmostHeight = (height) => {
    		if (height > 0 && heightReportedBeforePassiveEffect === null) {
    		heightReportedBeforePassiveEffect = !passiveEffectFlushed;
    		}
    		notifyParentFrontmostHeight?.(height);
    		};
    		context.notifyParentHasNestedDrawer = (present) => {
    		if (present && presenceReportedBeforePassiveEffect === null) {
    		presenceReportedBeforePassiveEffect = !passiveEffectFlushed;
    		}
    		notifyParentHasNestedDrawer?.(present);
    		};
    		}
    	</script>

    `;

		const PopupPhaseBoundary = svelte`
    	<script lang="ts">
			import { useIsoLayoutEffect } from '../../../src/base/utils/useIsoLayoutEffect.svelte.js';
			import { useDialogRootContext } from '../../../src/base/react/dialog/root/DialogRootContext.svelte.js';
			import { useDrawerRootContext } from '../../../src/base/react/drawer/root/DrawerRootContext.svelte.js';
    		    		    		    		let { passiveEffectFlushed } = $props();
    		useDialogRootContext().useState('open');
    		useDrawerRootContext();
    		passiveEffectFlushed = false;
    		useIsoLayoutEffect(() => {
    		passiveEffectFlushed = false;
    		});
    		$effect(() => {
    		passiveEffectFlushed = true;
    		}); /* PORT-TODO: effect deps none */
    	</script>

    `;

		const TestCase = svelte`
    	<script lang="ts">
    		let { PassiveEffectBoundary, passiveEffectFlushed, ChildDrawerMethodProbe, patchedDrawerContexts, heightReportedBeforePassiveEffect, presenceReportedBeforePassiveEffect, PopupPhaseBoundary, childOpen } = $props();
    	</script>
    	<Drawer.Root defaultOpen modal={false}>
    		<Drawer.Portal>
    			<Drawer.Viewport>
    				<Drawer.Popup data-testid="parent-popup">
    					<PassiveEffectBoundary childOpen={childOpen} {passiveEffectFlushed} />
    					<Drawer.Root open={childOpen} modal={false}>
    						<ChildDrawerMethodProbe {patchedDrawerContexts} {heightReportedBeforePassiveEffect} {passiveEffectFlushed} {presenceReportedBeforePassiveEffect} />
    						<Drawer.Portal keepMounted>
    							<Drawer.Viewport>
    								<Drawer.Popup initialFocus={false} {@attach (node) => { ((element) => {
                            if (element) {
                              Object.defineProperty(element, 'offsetHeight', {
                                configurable: true,
                                value: 100,
                              });
                            }
                          })(node); return () => ((element) => {
                            if (element) {
                              Object.defineProperty(element, 'offsetHeight', {
                                configurable: true,
                                value: 100,
                              });
                            }
                          })(null); }}>
    									<PopupPhaseBoundary {passiveEffectFlushed} />
    									Child drawer
    								</Drawer.Popup>
    							</Drawer.Viewport>
    						</Drawer.Portal>
    					</Drawer.Root>
    				</Drawer.Popup>
    			</Drawer.Viewport>
    		</Drawer.Portal>
    	</Drawer.Root>
    `;

		const { setProps } = await render(TestCase, {
			props: {
				childOpen: false,
				PassiveEffectBoundary,
				passiveEffectFlushed,
				ChildDrawerMethodProbe,
				patchedDrawerContexts,
				heightReportedBeforePassiveEffect,
				presenceReportedBeforePassiveEffect,
				PopupPhaseBoundary,
			},
		});

		await setProps({ childOpen: true });

		expect(heightReportedBeforePassiveEffect).toBe(true);
		expect(presenceReportedBeforePassiveEffect).toBe(true);
		const parentPopup = screen.getByTestId('parent-popup');
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
		expect(parentPopup.style.getPropertyValue('--drawer-frontmost-height')).toBe('100px');
	});

	it('keeps the parent nested state when a closed handle-backed nested drawer mounts', async () => {
		const handle = Drawer.createHandle();

		await render(
			svelte`
      	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { handle } = $props(); </script>
      	<Drawer.Root open modal={false}>
      		<Drawer.Portal>
      			<Drawer.Viewport>
      				<Drawer.Popup data-testid="parent-popup">
      					<Drawer.Root open modal={false}>
      						<Drawer.Portal>
      							<Drawer.Viewport>
      								<Drawer.Popup>Open child</Drawer.Popup>
      							</Drawer.Viewport>
      						</Drawer.Portal>
      					</Drawer.Root>
      					<!-- Must come after the open sibling so its layout effect runs last. -->
      					<Drawer.Root handle={handle} modal={false}>
      						<Drawer.Portal>
      							<Drawer.Viewport>
      								<Drawer.Popup>Closed child</Drawer.Popup>
      							</Drawer.Viewport>
      						</Drawer.Portal>
      					</Drawer.Root>
      				</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
			{ props: { handle } },
		);

		const parentPopup = screen.getByTestId('parent-popup');
		await waitFor(() => {
			expect(parentPopup).toHaveAttribute('data-nested-drawer-open');
		});
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
	});

	it('does not treat dialogs inside nested drawers as nested drawers', async () => {
		await render(
			svelte`
      	<Drawer.Root open modal={false}>
      		<Drawer.Portal>
      			<Drawer.Viewport>
      				<Drawer.Popup data-testid="parent-popup">
      					<Drawer.Root open modal={false}>
      						<Drawer.Portal>
      							<Drawer.Viewport>
      								<Drawer.Popup data-testid="child-popup">
      									<Dialog.Root modal={false}>
      										<Dialog.Trigger>Open dialog</Dialog.Trigger>
      										<Dialog.Portal>
      											<Dialog.Popup data-testid="dialog-popup">Dialog</Dialog.Popup>
      										</Dialog.Portal>
      									</Dialog.Root>
      								</Drawer.Popup>
      							</Drawer.Viewport>
      						</Drawer.Portal>
      					</Drawer.Root>
      				</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
		);

		const parentPopup = screen.getByTestId('parent-popup');
		const childPopup = screen.getByTestId('child-popup');
		const observedNestedDrawerCounts = [parentPopup.style.getPropertyValue('--nested-drawers')];

		const observer = new MutationObserver(() => {
			observedNestedDrawerCounts.push(parentPopup.style.getPropertyValue('--nested-drawers'));
		});

		observer.observe(parentPopup, {
			attributeFilter: ['style'],
			attributes: true,
		});

		await waitFor(() => {
			expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		});
		expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

		await act(async () => {
			screen.getByRole('button', { name: 'Open dialog' }).click();
		});

		await waitFor(() => {
			expect(screen.getByTestId('dialog-popup')).toBeVisible();
		});
		await waitFor(() => {
			expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		});
		expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

		observer.disconnect();

		expect(observedNestedDrawerCounts).not.toContain('2');
	});

	it('does not treat alert dialogs inside nested drawers as nested drawers', async () => {
		await render(
			svelte`
      	<script lang="ts"> import { Drawer } from '../../../src/index.js'; import { AlertDialog } from '../../../src/index.js'; </script>
      	<Drawer.Root open modal={false}>
      		<Drawer.Portal>
      			<Drawer.Viewport>
      				<Drawer.Popup data-testid="parent-popup">
      					<Drawer.Root open modal={false}>
      						<Drawer.Portal>
      							<Drawer.Viewport>
      								<Drawer.Popup data-testid="child-popup">
      									<AlertDialog.Root>
      										<AlertDialog.Trigger>Open alert dialog</AlertDialog.Trigger>
      										<AlertDialog.Portal>
      											<AlertDialog.Popup data-testid="alert-dialog-popup">
      												Alert dialog
      												<AlertDialog.Close>Close alert dialog</AlertDialog.Close>
      											</AlertDialog.Popup>
      										</AlertDialog.Portal>
      									</AlertDialog.Root>
      								</Drawer.Popup>
      							</Drawer.Viewport>
      						</Drawer.Portal>
      					</Drawer.Root>
      				</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
		);

		const parentPopup = screen.getByTestId('parent-popup');
		const childPopup = screen.getByTestId('child-popup');
		const observedNestedDrawerCounts = [parentPopup.style.getPropertyValue('--nested-drawers')];

		const observer = new MutationObserver(() => {
			observedNestedDrawerCounts.push(parentPopup.style.getPropertyValue('--nested-drawers'));
		});

		observer.observe(parentPopup, {
			attributeFilter: ['style'],
			attributes: true,
		});

		await waitFor(() => {
			expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		});
		expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

		await act(async () => {
			screen.getByRole('button', { name: 'Open alert dialog' }).click();
		});

		await waitFor(() => {
			expect(screen.getByTestId('alert-dialog-popup')).toBeVisible();
		});
		await waitFor(() => {
			expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		});
		expect(childPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(childPopup).not.toHaveAttribute('data-nested-drawer-open');

		observer.disconnect();

		expect(observedNestedDrawerCounts).not.toContain('2');
	});

	it('clears parent nested drawer state as soon as a nested drawer closes', async () => {
		await render(
			svelte`
      	<Drawer.Root open modal={false}>
      		<Drawer.Portal>
      			<Drawer.Viewport>
      				<Drawer.Popup data-testid="parent-popup">
      					<Drawer.Root modal={false}>
      						<Drawer.Trigger>Open nested drawer</Drawer.Trigger>
      						<Drawer.Portal keepMounted>
      							<Drawer.Viewport>
      								<Drawer.Popup data-testid="child-popup">
      									<Drawer.Close>Close nested drawer</Drawer.Close>
      								</Drawer.Popup>
      							</Drawer.Viewport>
      						</Drawer.Portal>
      					</Drawer.Root>
      				</Drawer.Popup>
      			</Drawer.Viewport>
      		</Drawer.Portal>
      	</Drawer.Root>
      `,
		);

		const parentPopup = screen.getByTestId('parent-popup');
		const childPopup = screen.getByTestId('child-popup');

		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');

		await act(async () => {
			screen.getByRole('button', { name: 'Open nested drawer' }).click();
		});

		await waitFor(() => {
			expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		});
		expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');

		await act(async () => {
			screen.getByRole('button', { name: 'Close nested drawer' }).click();
		});

		expect(childPopup).toBeInTheDocument();
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
	});

	it.skipIf(isJSDOM)(
		'clears parent nested drawer state when a nested drawer starts closing before unmount',
		async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const style = `
        @keyframes test-drawer-exit {
          to {
            opacity: 0;
          }
        }

        .animation-test-child-popup[data-ending-style] {
          animation: test-drawer-exit 100ms;
        }
      `;

			try {
				await render(
					svelte`
          	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { style } = $props(); </script>
          	<div>
          		{@html '<style>' + style + '</style>'}
          		<Drawer.Root open modal={false}>
          			<Drawer.Portal>
          				<Drawer.Viewport>
          					<Drawer.Popup data-testid="parent-popup">
          						<Drawer.Root defaultOpen modal={false}>
          							<Drawer.Portal>
          								<Drawer.Viewport>
          									<Drawer.Popup class="animation-test-child-popup" data-testid="child-popup">
          										<Drawer.Close>Close nested drawer</Drawer.Close>
          									</Drawer.Popup>
          								</Drawer.Viewport>
          							</Drawer.Portal>
          						</Drawer.Root>
          					</Drawer.Popup>
          				</Drawer.Viewport>
          			</Drawer.Portal>
          		</Drawer.Root>
          	</div>
          `,
					{ props: { style } },
				);

				const parentPopup = screen.getByTestId('parent-popup');

				await waitFor(() => {
					expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
				});
				expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');

				await act(async () => {
					screen.getByRole('button', { name: 'Close nested drawer' }).click();
				});

				await waitFor(() => {
					expect(screen.getByTestId('child-popup')).toHaveAttribute('data-ending-style');
				});
				expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
				expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');

				await waitFor(() => {
					expect(screen.queryByTestId('child-popup')).toBeNull();
				});
			} finally {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			}
		},
	);

	it.skipIf(isJSDOM)('keeps a fixed height applied while a nested drawer closes', async () => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

		const style = `
        @keyframes test-drawer-exit {
          to {
            opacity: 0;
          }
        }

        .animation-test-parent-popup {
          height: var(--drawer-height, auto);
          overflow: hidden;
          transition: height 100ms linear;
        }

        .animation-test-parent-popup[data-nested-drawer-open] {
          height: var(--drawer-frontmost-height, var(--drawer-height));
        }

        .animation-test-parent-content {
          display: block;
          height: 160px;
        }

        .animation-test-child-content {
          display: block;
          height: 64px;
        }

        .animation-test-child-popup[data-ending-style] {
          animation: test-drawer-exit 100ms;
        }
      `;

		try {
			await render(
				svelte`
        	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { style } = $props(); </script>
        	<div>
        		{@html '<style>' + style + '</style>'}
        		<Drawer.Root open modal={false}>
        			<Drawer.Portal>
        				<Drawer.Viewport>
        					<Drawer.Popup class="animation-test-parent-popup" data-testid="parent-popup">
        						<div class="animation-test-parent-content">
        						</div>
        						<Drawer.Root modal={false}>
        							<Drawer.Trigger>Open nested drawer</Drawer.Trigger>
        							<Drawer.Portal>
        								<Drawer.Viewport>
        									<Drawer.Popup class="animation-test-child-popup" data-testid="child-popup">
        										<div class="animation-test-child-content">
        										</div>
        										<Drawer.Close>Close nested drawer</Drawer.Close>
        									</Drawer.Popup>
        								</Drawer.Viewport>
        							</Drawer.Portal>
        						</Drawer.Root>
        					</Drawer.Popup>
        				</Drawer.Viewport>
        			</Drawer.Portal>
        		</Drawer.Root>
        	</div>
        `,
				{ props: { style } },
			);

			const parentPopup = screen.getByTestId('parent-popup');
			await act(async () => {
				screen.getByRole('button', { name: 'Open nested drawer' }).click();
			});

			await waitFor(() => {
				expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
			});
			await waitFor(() => {
				expect(parentPopup.style.getPropertyValue('--drawer-height')).not.toBe('');
			});

			const mutations: Array<{ hasNested: boolean; drawerHeight: string }> = [];
			const observer = new MutationObserver(() => {
				mutations.push({
					hasNested: parentPopup.hasAttribute('data-nested-drawer-open'),
					drawerHeight: parentPopup.style.getPropertyValue('--drawer-height'),
				});
			});

			observer.observe(parentPopup, {
				attributeFilter: ['data-nested-drawer-open', 'style'],
				attributes: true,
			});

			await act(async () => {
				screen.getByRole('button', { name: 'Close nested drawer' }).click();
			});

			await waitFor(() => {
				expect(screen.getByTestId('child-popup')).toHaveAttribute('data-ending-style');
			});
			await waitFor(() => {
				expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
			});
			await waitFor(() => {
				expect(parentPopup.style.getPropertyValue('--drawer-height')).not.toBe('');
			});
			await waitFor(() => {
				expect(
					mutations.some((mutation) => !mutation.hasNested && mutation.drawerHeight !== ''),
				).toBe(true);
			});

			observer.disconnect();

			await waitFor(() => {
				expect(screen.queryByTestId('child-popup')).toBeNull();
			});
		} finally {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
		}
	});

	it.skipIf(isJSDOM)(
		'restores a fixed height before nested state when reopening a nested drawer',
		async () => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			const style = `
        .animation-test-parent-popup {
          height: var(--drawer-height, auto);
          overflow: hidden;
          transition: height 100ms linear;
        }

        .animation-test-parent-popup[data-nested-drawer-open] {
          height: var(--drawer-frontmost-height, var(--drawer-height));
        }

        .animation-test-parent-content {
          display: block;
          height: 160px;
        }

        .animation-test-child-content {
          display: block;
          height: 64px;
        }
      `;

			try {
				await render(
					svelte`
          	<script lang="ts"> import { Drawer } from '../../../src/index.js'; let { style } = $props(); </script>
          	<div>
          		{@html '<style>' + style + '</style>'}
          		<Drawer.Root open modal={false}>
          			<Drawer.Portal>
          				<Drawer.Viewport>
          					<Drawer.Popup class="animation-test-parent-popup" data-testid="parent-popup">
          						<div class="animation-test-parent-content">
          						</div>
          						<Drawer.Root modal={false}>
          							<Drawer.Trigger>Open nested drawer</Drawer.Trigger>
          							<Drawer.Portal>
          								<Drawer.Viewport>
          									<Drawer.Popup data-testid="child-popup">
          										<div class="animation-test-child-content">
          										</div>
          										<Drawer.Close>Close nested drawer</Drawer.Close>
          									</Drawer.Popup>
          								</Drawer.Viewport>
          							</Drawer.Portal>
          						</Drawer.Root>
          					</Drawer.Popup>
          				</Drawer.Viewport>
          			</Drawer.Portal>
          		</Drawer.Root>
          	</div>
          `,
					{ props: { style } },
				);

				const parentPopup = screen.getByTestId('parent-popup');
				await act(async () => {
					screen.getByRole('button', { name: 'Open nested drawer' }).click();
				});

				await waitFor(() => {
					expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
				});

				await act(async () => {
					screen.getByRole('button', { name: 'Close nested drawer' }).click();
				});

				await waitFor(() => {
					expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
				});
				await waitFor(() => {
					expect(screen.queryByTestId('child-popup')).toBeNull();
				});

				const mutations: Array<{ hasNested: boolean; drawerHeight: string }> = [];
				const observer = new MutationObserver(() => {
					mutations.push({
						hasNested: parentPopup.hasAttribute('data-nested-drawer-open'),
						drawerHeight: parentPopup.style.getPropertyValue('--drawer-height'),
					});
				});

				observer.observe(parentPopup, {
					attributeFilter: ['data-nested-drawer-open', 'style'],
					attributes: true,
				});

				await act(async () => {
					screen.getByRole('button', { name: 'Open nested drawer' }).click();
				});

				await waitFor(() => {
					expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
				});
				await waitFor(() => {
					expect(mutations.find((mutation) => mutation.hasNested)?.drawerHeight).not.toBe('');
				});
				observer.disconnect();
			} finally {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			}
		},
	);
});
