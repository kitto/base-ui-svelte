// Ported from mui/base-ui packages/react/src/combobox/root/ComboboxRoot.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import {
	act,
	fireEvent,
	flushMicrotasks,
	screen,
	waitFor,
	ignoreActWarnings,
} from '../../utils/index.js';
import {
	createRenderer,
	isJSDOM,
	isScrollLocked,
	popupConformanceTests,
	popupListConformanceTests,
	svelte,
} from '../../utils/index.js';
import { Combobox, ComboboxSeparatorDataAttributes } from '../../../src/index.js';
import { REASONS } from '../../../src/base/react/internals/reasons.js';

const AsyncItemsCombobox = svelte`
	<script lang="ts">
		let items = $state.raw(['Apple', 'Banana', 'Cherry']);
		const setItems = (next: any) => { items = typeof next === 'function' ? next(items) : next; };
		let selectedValue = $state.raw<string | null>(null);
		const setSelectedValue = (next: any) => { selectedValue = typeof next === 'function' ? next(selectedValue) : next; };
	</script>
	<Combobox.Root items={items} onValueChange={(value: string | null) => {
        setSelectedValue(value);
      }} onOpenChangeComplete={(open) => {
        if (!open && selectedValue) {
          setItems([selectedValue]);
        }
      }}>
		<Combobox.Input data-testid="input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						{#snippet item(item: string)}
							<Combobox.Item value={item}>
								{item}
							</Combobox.Item>
						{/snippet}
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
`;

const SelectedIndexProbe = svelte`
	<script lang="ts">
		import { useComboboxRootContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
		const store = useComboboxRootContext();
		const selectedIndex = $derived(store.useState('selectedIndex'));
	</script>
	<div data-testid="selected-index">
		{#if selectedIndex === null}
			null
		{:else}
			{'' + (selectedIndex)}
		{/if}
	</div>
`;

function getHiddenControl() {
	return screen
		.getAllByRole<HTMLInputElement>('textbox', { hidden: true })
		.find((element) => element.getAttribute('aria-hidden') === 'true')!;
}

const ActiveIndexProbe = svelte`
	<script lang="ts">
		import { useComboboxRootContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
		const store = useComboboxRootContext();
		const activeIndex = $derived(store.useState('activeIndex'));
	</script>
	<div data-testid="active-index">
		{#if activeIndex === null}
			null
		{:else}
			{'' + (activeIndex)}
		{/if}
	</div>
`;

const ClearActiveIndexButton = svelte`
	<script lang="ts">
		import { useComboboxRootContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
		const store = useComboboxRootContext();
	</script>
	<button type="button" onclick={() => store.context.setIndices({ activeIndex: null })}>Clear highlight</button>
`;

const MultiplePopupCombobox = svelte`
	<script lang="ts">
		let { ActiveIndexProbe, ...props } = $props();
		const {
		items = ['apple', 'banana', 'cherry'],
		defaultValue = ['apple', 'banana'],
		onItemHighlighted,
		} = $derived(props);
	</script>
	<Combobox.Root items={items} multiple defaultValue={defaultValue} onItemHighlighted={onItemHighlighted}>
		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
		<ActiveIndexProbe />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.Input data-testid="input" />
					<Combobox.List>
						{#snippet item(item: string)}
							<Combobox.Item value={item}>
								{item}
							</Combobox.Item>
						{/snippet}
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
`;

function isElementOrAncestorInert(element: HTMLElement) {
	let current: HTMLElement | null = element;
	while (current) {
		if (
			current.getAttribute('aria-hidden') === 'true' ||
			current.hasAttribute('inert') ||
			current.hasAttribute('data-base-ui-inert')
		) {
			return true;
		}
		current = current.parentElement;
	}
	return false;
}

describe('<Combobox.Root />', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	it('exposes the orientation attribute rendered by Separator', async () => {
		await render(svelte`
    	<Combobox.Separator orientation="vertical" />
    `);

		const separator = screen.getByRole('presentation');
		expect(separator).toHaveAttribute(ComboboxSeparatorDataAttributes.orientation, 'vertical');
	});

	popupConformanceTests({
		createComponent: svelte`
      	<script lang="ts"> let { root, portal, popup } = $props(); </script>
      	<Combobox.Root {...root}>
      		<Combobox.Input data-testid="trigger" />
      		<Combobox.Portal {...portal}>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List {...popup}>
      						<Combobox.Item value="item">Item</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		render,
		triggerMouseAction: 'click',
		expectedPopupRole: 'listbox',
		combobox: true,
		openReason: REASONS.inputPress,
		// The `popup` props go to the List (it carries the listbox role), which has no exit state.
		exitAnimation: false,
	});

	popupListConformanceTests({
		createComponent: svelte`
      	<script lang="ts"> let { items, root, scrollerStyle, disabledItems, itemStyle, onItemClick } = $props(); </script>
      	<Combobox.Root items={items} {...root}>
      		<Combobox.Input data-testid="trigger" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup">
      					<Combobox.List data-testid="scroller" style={scrollerStyle}>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item} disabled={disabledItems.includes(item)} style={itemStyle} onclick={onItemClick}>
      								<span>
      									{item}
      								</span>
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		render,
		itemRole: 'option',
		focusModel: 'virtual',
		homeEnd: false,
		selectable: true,
		spaceActivates: false,
		enterSpaceOpen: false,
		typeahead: false,
		modal: false,
		triggerClickCloses: false,
		listEnd: 'escape',
	});

	describe('IME composition', () => {
		// Browsers report keyCode 229 for every keydown an IME handles, including the committing Enter.
		it('does not select the highlighted item with an Enter that commits IME text', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root items={['a', 'b', 'c']} onValueChange={onValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);

			const input = screen.getByTestId('input');
			await act(async () => {
				input.focus();
			});
			await user.keyboard('{ArrowDown}');
			const optionA = await screen.findByRole('option', { name: 'a' });
			await waitFor(() => {
				expect(optionA).toHaveAttribute('data-highlighted');
			});

			fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, which: 229 });
			await flushMicrotasks();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(input).toHaveAttribute('aria-expanded', 'true');
			expect(optionA).toHaveAttribute('data-highlighted');
		});

		it('does not move the highlight with arrow keys that pick an IME candidate', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['a', 'b', 'c']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await act(async () => {
				input.focus();
			});
			await user.keyboard('{ArrowDown}');
			const optionA = await screen.findByRole('option', { name: 'a' });
			await waitFor(() => {
				expect(optionA).toHaveAttribute('data-highlighted');
			});

			// Chrome reports keys handled by an active IME composition with keyCode 229.
			fireEvent.keyDown(input, { key: 'ArrowDown', keyCode: 229, which: 229 });
			await flushMicrotasks();

			expect(optionA).toHaveAttribute('data-highlighted');
		});
	});

	describe('manual unmount lifecycle', () => {
		const Popup = svelte`
    	<script lang="ts">
    		let { ...props } = $props();
    		let open = $state.raw(props.defaultOpen ?? false);
    		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
    	</script>
    	<Combobox.Root {...props} open={props.open ?? open} onOpenChange={(nextOpen, details) => {
            props.onOpenChange?.(nextOpen, details);
            if (!details.isCanceled) {
              setOpen(nextOpen);
            }
          }}>
    		<Combobox.Input />
    		<Combobox.Portal>
    			<Combobox.Positioner>
    				<Combobox.Popup>
    					<Combobox.List>
    						<Combobox.Item value="apple">Apple</Combobox.Item>
    					</Combobox.List>
    				</Combobox.Popup>
    			</Combobox.Positioner>
    		</Combobox.Portal>
    	</Combobox.Root>
    `;

		it('automatically unmounts with an actions ref and completes closing once', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			const { user } = await render(Popup, {
				props: { actionsRef: actionsRef, onOpenChangeComplete: onOpenChangeComplete },
			});

			expect(onOpenChangeComplete).not.toHaveBeenCalled();
			await user.click(screen.getByRole('combobox'));
			await screen.findByRole('listbox');
			await user.keyboard('{Escape}');
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

			// Calling the action after the automatic unmount must not repeat the completion.
			act(() => actionsRef.current!.unmount());
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it('keeps the popup mounted until the unmount action completes closing', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			const { user, setProps } = await render(Popup, {
				props: {
					defaultOpen: true,
					actionsRef: actionsRef,
					onOpenChangeComplete: onOpenChangeComplete,
					onOpenChange: (open, details) => {
						if (!open) {
							details.preventUnmountOnClose();
						}
					},
				},
			});

			await user.click(screen.getByRole('option'));
			expect(screen.queryByRole('listbox')).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			act(() => actionsRef.current!.unmount());
			expect(screen.queryByRole('listbox')).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

			await setProps({ open: true });
			await screen.findByRole('listbox');
			await setProps({ open: false });
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
		});

		it('clears the opt-out when a controlled reopen interrupts a pending unmount', async () => {
			const onOpenChangeComplete = vi.fn();
			const { user, setProps } = await render(Popup, {
				props: {
					defaultOpen: true,
					onOpenChangeComplete: onOpenChangeComplete,
					onOpenChange: (open, details) => {
						if (!open) {
							details.preventUnmountOnClose();
						}
					},
				},
			});

			await user.click(screen.getByRole('option'));
			expect(screen.queryByRole('listbox')).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			await setProps({ open: true });
			await setProps({ open: false });
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it('ignores an opt-out on a canceled close', async () => {
			let cancel = true;
			const { user } = await render(Popup, {
				props: {
					defaultOpen: true,
					onOpenChange: (open, details) => {
						if (!open && cancel) {
							details.preventUnmountOnClose();
							details.cancel();
						}
					},
				},
			});

			await user.click(screen.getByRole('option'));
			expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
			expect(screen.queryByRole('listbox')).not.toBe(null);
			cancel = false;
			await user.click(screen.getByRole('option'));
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
		});

		it('keeps the opt-out when a controlled close is applied in a transition', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			const App = svelte`
      	<script lang="ts">
      		let { actionsRef, onOpenChangeComplete, Popup } = $props();
      		let open = $state.raw(true);
      		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
      	</script>
      	<Popup open={open} actionsRef={actionsRef} onOpenChangeComplete={onOpenChangeComplete} onOpenChange={(nextOpen, details) => {
              if (!nextOpen) {
                details.preventUnmountOnClose();
              }
              ((fn: () => void) => fn())(() => setOpen(nextOpen));
            }} />
      `;

			const { user } = await render(App, { props: { actionsRef, onOpenChangeComplete, Popup } });
			await user.click(screen.getByRole('option'));
			await waitFor(() =>
				expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false'),
			);
			expect(screen.queryByRole('listbox')).not.toBe(null);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

			act(() => actionsRef.current!.unmount());
			expect(screen.queryByRole('listbox')).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it('closes through the `close` action so `onOpenChange` can opt out', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const reasons: string[] = [];
			await render(Popup, {
				props: {
					defaultOpen: true,
					actionsRef: actionsRef,
					onOpenChange: (open, details) => {
						reasons.push(details.reason);
						if (!open) {
							details.preventUnmountOnClose();
						}
					},
				},
			});

			act(() => actionsRef.current!.close());
			expect(reasons).toEqual([REASONS.imperativeAction]);
			expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
			expect(screen.queryByRole('listbox')).not.toBe(null);

			act(() => actionsRef.current!.unmount());
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('ignores `unmount` while the popup is open', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			await render(Popup, {
				props: {
					defaultOpen: true,
					actionsRef: actionsRef,
					onOpenChangeComplete: onOpenChangeComplete,
				},
			});
			const popup = screen.getByRole('listbox');

			act(() => actionsRef.current!.unmount());

			expect(screen.getByRole('listbox')).toBe(popup);
			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
		});

		it('unmounts when `close` and `unmount` are called in one batch', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			await render(Popup, {
				props: {
					defaultOpen: true,
					actionsRef: actionsRef,
					onOpenChangeComplete: onOpenChangeComplete,
					onOpenChange: (open, details) => {
						if (!open) {
							details.preventUnmountOnClose();
						}
					},
				},
			});

			act(() => {
				actionsRef.current!.close();
				actionsRef.current!.unmount();
			});

			expect(screen.queryByRole('listbox')).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});

		it('still unmounts on a later close after `unmount` was called while open', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			const { user } = await render(Popup, {
				props: {
					defaultOpen: true,
					actionsRef: actionsRef,
					onOpenChangeComplete: onOpenChangeComplete,
				},
			});

			// A stale exit-animation callback can call `unmount()` after a quick reopen.
			act(() => actionsRef.current!.unmount());
			expect(screen.queryByRole('listbox')).not.toBe(null);

			await user.keyboard('{Escape}');
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
		});

		it('still unmounts on a later close after `unmount` and a reopen in one batch', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			let reopenOnComplete = true;
			let optOut = true;
			const App = svelte`
      	<script lang="ts">
      		let { actionsRef, shouldOptOut, onOpenChangeComplete, shouldReopenOnComplete, onReopen, Popup } = $props();
      		let open = $state.raw(true);
      		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
      	</script>
      	<Popup open={open} actionsRef={actionsRef} onOpenChange={(nextOpen, details) => {
              if (!nextOpen && shouldOptOut()) {
                details.preventUnmountOnClose();
              }
              setOpen(nextOpen);
            }} onOpenChangeComplete={(nextOpen) => {
              onOpenChangeComplete(nextOpen);
              // An exit-animation callback that reopens right after it unmounts.
              if (!nextOpen && shouldReopenOnComplete()) {
                onReopen();
                setOpen(true);
              }
            }} />
      `;

			const { user } = await render(App, {
				props: {
					actionsRef,
					shouldOptOut: () => optOut,
					onOpenChangeComplete,
					shouldReopenOnComplete: () => reopenOnComplete,
					onReopen: () => {
						reopenOnComplete = false;
					},
					Popup,
				},
			});
			act(() => actionsRef.current!.close());
			expect(screen.queryByRole('listbox')).not.toBe(null);

			act(() => actionsRef.current!.unmount());
			expect(screen.queryByRole('listbox')).not.toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);

			optOut = false;
			await user.click(screen.getByRole('option'));
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(2);
		});

		it('does not call `onOpenChange` when the `close` action is called while closed', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChange = vi.fn();
			await render(Popup, { props: { actionsRef: actionsRef, onOpenChange: onOpenChange } });

			act(() => actionsRef.current!.close());
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
		});

		it('completes closing once when `unmount` is called twice in one batch', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			const { user } = await render(Popup, {
				props: {
					defaultOpen: true,
					actionsRef: actionsRef,
					onOpenChangeComplete: onOpenChangeComplete,
					onOpenChange: (open, details) => {
						if (!open) {
							details.preventUnmountOnClose();
						}
					},
				},
			});

			await user.click(screen.getByRole('option'));
			expect(screen.queryByRole('listbox')).not.toBe(null);

			act(() => {
				actionsRef.current!.unmount();
				actionsRef.current!.unmount();
			});
			expect(screen.queryByRole('listbox')).toBe(null);
			expect(onOpenChangeComplete.mock.calls.filter(([open]) => !open)).toHaveLength(1);
		});
	});
	describe('server-side rendering', () => {
		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils (server-compiled
		// components plus hydrate). Unskip when it lands.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('sets combobox aria attributes on the input', () => {
			renderToString(
				svelte`
        	<Combobox.Root>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner />
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			expect(input).toHaveAttribute('role', 'combobox');
			expect(input).toHaveAttribute('aria-expanded', 'false');
			expect(input).toHaveAttribute('aria-autocomplete', 'list');
			expect(input).toHaveAttribute('aria-haspopup', 'listbox');
		});

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils (server-compiled
		// components plus hydrate). Unskip when it lands.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('sets combobox aria attributes on the trigger when input is inside popup', () => {
			renderToString(
				svelte`
        	<Combobox.Root>
        		<Combobox.Trigger data-testid="trigger" />
        		<Combobox.Portal>
        			<Combobox.Positioner />
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const trigger = screen.getByTestId('trigger');

			expect(trigger).toHaveAttribute('role', 'combobox');
			expect(trigger).toHaveAttribute('aria-expanded', 'false');
			expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
		});

		// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils (server-compiled
		// components plus hydrate). Unskip when it lands.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('does not link Combobox.Label to trigger before hydration', () => {
			renderToString(
				svelte`
        	<Combobox.Root inline>
        		<Combobox.Label data-testid="label">Food</Combobox.Label>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Input data-testid="input" />
        	</Combobox.Root>
        `,
			);

			const label = screen.getByTestId('label');
			const trigger = screen.getByTestId('trigger');

			expect(label.id).not.toBe('');
			expect(trigger.id).not.toBe('');
			expect(trigger).not.toHaveAttribute('aria-labelledby');
		});
	});

	it('does not focus input when closing via trigger click (input inside popup)', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root items={['One', 'Two', 'Three']}>
      		<Combobox.Trigger data-testid="trigger">
      			<Combobox.Value />
      		</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup aria-label="Demo">
      					<Combobox.Input data-testid="input" aria-label="combobox-input" />
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const trigger = screen.getByTestId('trigger');
		await user.click(trigger);

		expect(await screen.findByRole('listbox')).not.toBe(null);

		const input = await screen.findByRole('combobox', { name: 'combobox-input' });
		await waitFor(() => expect(input).toHaveFocus());

		await user.click(trigger);
		await waitFor(() => {
			expect(trigger).toHaveFocus();
		});
	});

	describe('input inside popup composition', () => {
		it('selects with the keyboard, restores focus, and resets the query on reopen', async () => {
			const items = ['Apple', 'Banana', 'Cherry'];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items}>
        		<Combobox.Trigger data-testid="trigger">
        			<Combobox.Value placeholder="Select a fruit" />
        		</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup aria-label="Fruits">
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const trigger = screen.getByTestId('trigger');
			await user.click(trigger);

			const input = await screen.findByTestId('input');
			await waitFor(() => expect(input).toHaveFocus());

			await user.type(input, 'ban');
			await user.keyboard('{ArrowDown}{Enter}');

			await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
			expect(trigger).toHaveFocus();
			expect(trigger).toHaveTextContent('Banana');

			await user.click(trigger);

			const reopenedInput = await screen.findByTestId('input');
			expect(reopenedInput).toHaveValue('');

			const banana = await screen.findByRole('option', { name: 'Banana' });
			expect(banana).toHaveAttribute('aria-selected', 'true');
			await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
		});

		it('discards an uncommitted query on Escape and preserves the selection', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root items={['Apple', 'Banana', 'Cherry']} defaultValue="Apple" onValueChange={onValueChange}>
        		<Combobox.Trigger data-testid="trigger">
        			<Combobox.Value />
        		</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup aria-label="Fruits">
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);

			const trigger = screen.getByTestId('trigger');
			await user.click(trigger);
			await user.type(await screen.findByTestId('input'), 'ban');
			await user.keyboard('{Escape}');

			await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
			expect(trigger).toHaveFocus();
			expect(trigger).toHaveTextContent('Apple');
			expect(onValueChange).not.toHaveBeenCalled();

			await user.click(trigger);

			expect(await screen.findByTestId('input')).toHaveValue('');
			expect(await screen.findByRole('option', { name: 'Apple' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
			expect(await screen.findByRole('option', { name: 'Banana' })).not.toBe(null);
		});

		it('keeps filtering responsive when the selection close is canceled', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['Apple', 'Apricot', 'Banana']} onOpenChange={(open, eventDetails) => {
            if (!open) {
              eventDetails.cancel();
            }
          }}>
        		<Combobox.Trigger data-testid="trigger">
        			<Combobox.Value placeholder="Select a fruit" />
        		</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup aria-label="Fruits">
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByTestId('trigger'));
			const input = await screen.findByTestId('input');
			await user.type(input, 'ap');
			await user.click(screen.getByRole('option', { name: 'Apple' }));

			expect(screen.getByRole('dialog')).not.toBe(null);
			expect(screen.getByTestId('trigger')).toHaveTextContent('Apple');

			await user.clear(input);
			await user.type(input, 'ba');

			expect(await screen.findByRole('option', { name: 'Banana' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'Apple' })).toBe(null);
		});

		it.skipIf(isJSDOM)(
			'clears a single-select query and restores the selection when reopening during the close animation',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				// Long enough that a slow run still reopens before the close finishes.
				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style, SelectedIndexProbe } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root items={['Apple', 'Banana']} defaultValue="Banana">
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<SelectedIndexProbe />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup">
          					<Combobox.Input data-testid="input" />
          					<Combobox.Empty>No matches</Combobox.Empty>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style, SelectedIndexProbe } },
				);

				const trigger = screen.getByTestId('trigger');
				await user.click(trigger);
				const input = await screen.findByTestId('input');
				await user.clear(input);
				await user.type(input, 'banana');
				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

				await user.click(trigger);

				await waitFor(() => expect(popup).not.toHaveAttribute('data-ending-style'));
				expect(screen.getByTestId('selected-index')).toHaveTextContent('1');
				expect(input).toHaveValue('');
				expect(screen.getByRole('option', { name: 'Apple' })).not.toBe(null);
				const bananaItem = screen.getByRole('option', { name: 'Banana' });
				await waitFor(() => expect(bananaItem).toHaveAttribute('data-highlighted'));
				await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', bananaItem.id));
			},
		);

		it.skipIf(isJSDOM)(
			'preserves a typed query when input reopens single-select during the close animation',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root items={['Apple', 'Banana']}>
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup">
          					<Combobox.Input data-testid="input" />
          					<Combobox.Empty>No matches</Combobox.Empty>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style } },
				);

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				await user.type(input, 'ap');
				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

				input.focus();
				await user.type(input, 'b', { skipClick: true });

				await waitFor(() => expect(popup).not.toHaveAttribute('data-ending-style'));
				expect(input).toHaveValue('apb');
				expect(screen.getByRole('status')).toHaveTextContent('No matches');
				expect(screen.queryByRole('option')).toBe(null);
			},
		);
	});

	it('does not aria-hide the input group when the input is outside the popup', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root items={['apple', 'banana']}>
      		<Combobox.InputGroup data-testid="group">
      			<Combobox.Input data-testid="input" />
      			<Combobox.Trigger>Open</Combobox.Trigger>
      		</Combobox.InputGroup>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="apple">apple</Combobox.Item>
      						<Combobox.Item value="banana">banana</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByTestId('input');
		const group = screen.getByTestId('group');

		await user.click(input);
		expect(await screen.findByRole('listbox')).not.toBe(null);
		await flushMicrotasks();

		expect(input).toHaveFocus();
		expect(group).not.toHaveAttribute('aria-hidden', 'true');
	});

	it('dismisses the popup when clicking a plain wrapper around the input', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root items={['apple', 'banana']}>
      		<div style="padding: 10px">
      			<span data-testid="pad">padding</span>
      			<Combobox.Input data-testid="input" />
      			<Combobox.Trigger>Open</Combobox.Trigger>
      		</div>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="apple">apple</Combobox.Item>
      						<Combobox.Item value="banana">banana</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		await user.click(screen.getByRole('button', { name: 'Open' }));
		expect(await screen.findByRole('listbox')).not.toBe(null);

		await user.click(screen.getByTestId('pad'));

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBe(null);
		});
	});

	// DIVERGENCE: a React portal keeps its React parent, so a press on portalled content bubbles
	// through the popup's React tree (Base UI's outside-press check reads that capture phase) and
	// doesn't count as outside. Svelte has no component-tree event propagation: content a portal
	// moves out of the popup's DOM is outside it.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('does not dismiss when pressing portalled content inside the popup but outside the list', async () => {
		const { user } = await render(
			svelte`
      	<script lang="ts"> import TestPortal from '../../utils/TestPortal.svelte'; </script>
      	<Combobox.Root defaultOpen>
      		<Combobox.Trigger>Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Input />
      					<Combobox.List>
      						<Combobox.Item value="apple">Apple</Combobox.Item>
      					</Combobox.List>
      					<TestPortal container={document.body}>
      						<div>Portalled content</div>
      					</TestPortal>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		await user.click(screen.getByText('Portalled content'));

		expect(screen.getByRole('listbox')).not.toBe(null);
	});

	it('does not navigate the list with arrow keys from portalled controls inside the popup', async () => {
		await render(
			svelte`
      	<script lang="ts"> import TestPortal from '../../utils/TestPortal.svelte'; let { ActiveIndexProbe } = $props(); </script>
      	<Combobox.Root defaultOpen>
      		<Combobox.Trigger>Open</Combobox.Trigger>
      		<ActiveIndexProbe />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Input />
      					<Combobox.List>
      						<Combobox.Item value="apple">Apple</Combobox.Item>
      					</Combobox.List>
      					<TestPortal container={document.body}>
      						<button type="button">Portalled control</button>
      					</TestPortal>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { ActiveIndexProbe } },
		);

		const portalledControl = screen.getByRole('button', { name: 'Portalled control' });
		portalledControl.focus();
		fireEvent.keyDown(portalledControl, { key: 'ArrowDown' });

		expect(screen.getByTestId('active-index')).toHaveTextContent('null');
	});

	it('does not dismiss when pressing content inside a nested popover', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root defaultOpen>
      		<Combobox.Trigger>Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Input />
      					<Combobox.List>
      						<Combobox.Item value="apple">Apple</Combobox.Item>
      					</Combobox.List>
      					<Popover.Root>
      						<Popover.Trigger>Open nested popover</Popover.Trigger>
      						<Popover.Portal>
      							<Popover.Positioner>
      								<Popover.Popup>
      									<button type="button">Nested focusable content</button>
      								</Popover.Popup>
      							</Popover.Positioner>
      						</Popover.Portal>
      					</Popover.Root>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		await user.click(screen.getByRole('button', { name: 'Open nested popover' }));

		await user.click(await screen.findByRole('button', { name: 'Nested focusable content' }));

		expect(screen.getByRole('listbox')).not.toBe(null);
	});

	it('wraps modal focus from popup controls back to the input', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root defaultOpen modal>
      		<Combobox.Trigger>Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Input />
      					<button type="button">Extra control</button>
      					<Combobox.List>
      						<Combobox.Item value="apple">Apple</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		const extraControl = screen.getByRole('button', { name: 'Extra control' });

		input.focus();
		await user.tab();
		expect(extraControl).toHaveFocus();

		await user.tab();
		await waitFor(() => expect(input).toHaveFocus());
	});

	it('does not cause infinite re-renders when items becomes undefined', async () => {
		const { setProps } = await render(
			svelte`
      	<script lang="ts">let { items } = $props();</script>
      	<Combobox.Root {items} defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List />
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { items: [] as string[] | undefined } },
		);

		await setProps({ items: undefined });

		expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
	});

	it('hides the trigger when popup is open with input outside the popup', async () => {
		const { user } = await render(
			svelte`
      	<div>
      		<button data-testid="outside">Outside</button>
      		<Combobox.Root items={['Apple', 'Banana']}>
      			<Combobox.Input data-testid="input" />
      			<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      			<Combobox.Portal>
      				<Combobox.Positioner>
      					<Combobox.Popup>
      						<Combobox.List>
      							{#snippet item(item: string)}
      								<Combobox.Item value={item}>
      									{item}
      								</Combobox.Item>
      							{/snippet}
      						</Combobox.List>
      					</Combobox.Popup>
      				</Combobox.Positioner>
      			</Combobox.Portal>
      		</Combobox.Root>
      	</div>
      `,
		);

		await user.click(screen.getByTestId('input'));

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).not.toBe(null);
		});

		const outside = screen.getByTestId('outside');
		const trigger = screen.getByTestId('trigger');

		await waitFor(() => {
			expect(isElementOrAncestorInert(outside)).toBe(true);
		});

		expect(isElementOrAncestorInert(trigger)).toBe(true);
	});

	it('does not render the start dismiss button while closed', async () => {
		await render(
			svelte`
      	<Combobox.Root items={['Apple', 'Banana']}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup">
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		expect(screen.queryByRole('button', { name: 'Dismiss' })).toBe(null);
	});

	it('renders internal dismiss buttons before the input and after the popup', async () => {
		const { user } = await render(
			svelte`
      	<div>
      		<button data-testid="outside">Outside</button>
      		<Combobox.Root defaultOpen modal items={['Apple', 'Banana']}>
      			<Combobox.Trigger>Open</Combobox.Trigger>
      			<Combobox.Portal>
      				<Combobox.Positioner>
      					<Combobox.Popup data-testid="popup" aria-label="Demo">
      						<Combobox.Input aria-label="Combobox input" />
      						<Combobox.List>
      							{#snippet item(item: string)}
      								<Combobox.Item value={item}>
      									{item}
      								</Combobox.Item>
      							{/snippet}
      						</Combobox.List>
      					</Combobox.Popup>
      				</Combobox.Positioner>
      			</Combobox.Portal>
      		</Combobox.Root>
      	</div>
      `,
		);

		const popup = screen.getByTestId('popup');
		const input = screen.getByRole('combobox', { name: 'Combobox input' });
		const [startDismissButton, endDismissButton] = screen.getAllByRole('button', {
			name: 'Dismiss',
		});
		const outside = screen.getByTestId('outside');

		expect(input.previousElementSibling).toBe(startDismissButton);
		expect(popup.nextElementSibling).toBe(endDismissButton);
		expect(startDismissButton).not.toHaveAttribute('tabindex');
		expect(endDismissButton).not.toHaveAttribute('tabindex');

		await waitFor(() => {
			expect(isElementOrAncestorInert(outside)).toBe(true);
		});

		await user.click(endDismissButton);

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBe(null);
		});
	});

	it('renders an internal dismiss button for the input-outside-popup pattern', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root items={['Apple', 'Banana']}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup">
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		await user.click(screen.getByTestId('input'));

		const popup = await screen.findByTestId('popup');
		const input = screen.getByTestId('input');
		const [startDismissButton, endDismissButton] = screen.getAllByRole('button', {
			name: 'Dismiss',
		});

		expect(input.previousElementSibling).toBe(startDismissButton);
		expect(popup.nextElementSibling).toBe(endDismissButton);
		expect(startDismissButton).not.toHaveAttribute('tabindex');
		expect(endDismissButton).not.toHaveAttribute('tabindex');

		await user.click(startDismissButton);

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBe(null);
		});
	});

	describe('selection behavior', () => {
		describe('single', () => {
			it('fires onOpenChange once with reason item-press on mouse click', async () => {
				const items = ['apple', 'banana'];
				const onOpenChange = vi.fn();

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { items, onOpenChange } = $props(); </script>
          	<Combobox.Root items={items} onOpenChange={onOpenChange}>
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items, onOpenChange } },
				);

				const input = screen.getByRole('combobox');
				await user.click(input);
				expect(screen.getByRole('listbox')).not.toBe(null);

				onOpenChange.mockClear();
				await user.click(screen.getByRole('option', { name: 'apple' }));

				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				expect(onOpenChange.mock.calls.length).toBe(1);
				expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
				expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				expect(onOpenChange.mock.lastCall?.[1].event instanceof MouseEvent).toBe(true);
			});

			it('fires onOpenChange once with reason item-press on Enter selection', async () => {
				const items = ['apple', 'banana'];
				const onOpenChange = vi.fn();

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { items, onOpenChange } = $props(); </script>
          	<Combobox.Root items={items} onOpenChange={onOpenChange}>
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items, onOpenChange } },
				);

				const input = screen.getByRole('combobox');
				await user.click(input);
				await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

				await user.keyboard('{ArrowDown}');
				onOpenChange.mockClear();
				await user.keyboard('{Enter}');

				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				expect(onOpenChange.mock.calls.length).toBe(1);
				expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
				expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				expect(onOpenChange.mock.lastCall?.[1].event instanceof KeyboardEvent).toBe(true);
			});

			it('should auto-close popup after selection when open state is uncontrolled', async () => {
				const items = ['apple', 'banana', 'cherry'];

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root items={items}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				const input = screen.getByTestId('input');
				const trigger = screen.getByTestId('trigger');
				await user.click(trigger);

				expect(await screen.findByRole('listbox')).not.toBe(null);
				expect(input).toHaveAttribute('aria-expanded', 'true');

				const appleOption = await screen.findByText('apple');
				await user.click(appleOption);

				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});
				expect(input).toHaveAttribute('aria-expanded', 'false');
			});

			it('syncs selected index when items change after close', async () => {
				const { user } = await render(AsyncItemsCombobox);

				const input = screen.getByTestId('input');
				await user.click(input);
				await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

				await user.click(screen.getByRole('option', { name: 'Cherry' }));
				await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

				await user.click(input);
				await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

				const cherryOption = screen.getByRole('option', { name: 'Cherry' });
				expect(cherryOption).toHaveAttribute('data-selected', '');
			});

			// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. A function
			// binding whose setter does nothing keeps the parent's value, as Base UI keeps a controlled prop.
			it('should not auto-close popup when open state is controlled', async () => {
				const items = ['apple', 'banana', 'cherry'];

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root items={items} bind:open={() => true, () => {}}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				await user.click(screen.getByText('apple'));
				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			it('should show all items when query is empty with enhanced filter', async () => {
				const items = ['apple', 'banana', 'cherry'];

				await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root items={items} defaultOpen>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				expect(screen.queryByText('apple')).not.toBe(null);
				expect(screen.queryByText('banana')).not.toBe(null);
				expect(screen.queryByText('cherry')).not.toBe(null);
			});

			it('should show all items when query matches current selection', async () => {
				const items = ['apple', 'banana', 'cherry'];

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root items={items} defaultValue="apple">
          		<Combobox.Input data-testid="input" />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				const input = screen.getByTestId('input');
				const trigger = screen.getByTestId('trigger');

				await user.click(trigger);

				const appleOption = await screen.findByText('apple');
				await user.click(appleOption);

				expect(input).toHaveValue('apple');

				await user.click(trigger);

				expect(await screen.findByText('apple')).not.toBe(null);
				expect(await screen.findByText('banana')).not.toBe(null);
				expect(await screen.findByText('cherry')).not.toBe(null);
			});

			it('should reset input value to selected value when popup closes without selection', async () => {
				const items = ['apple', 'banana', 'cherry'];
				const onInputValueChange = vi.fn();

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { items, onInputValueChange } = $props(); </script>
          	<Combobox.Root items={items} defaultValue="apple" onInputValueChange={onInputValueChange}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items, onInputValueChange } },
				);

				const input = screen.getByTestId('input');
				const trigger = screen.getByTestId('trigger');

				await user.click(trigger);
				const appleOption = await screen.findByText('apple');
				await user.click(appleOption);

				expect(input).toHaveValue('apple');

				await user.click(trigger);
				await user.type(input, 'xyz');
				expect(input).toHaveValue('applexyz');

				await user.click(document.body);

				await waitFor(() => expect(input).toHaveValue('apple'));
				expect(onInputValueChange.mock.lastCall?.[0]).toBe('apple');
				expect(onInputValueChange.mock.lastCall?.[1].reason).toBe('none');
			});

			it('should not auto-close during browser autofill', async () => {
				const items = ['apple', 'banana', 'cherry'];

				await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root items={items} name="test" defaultOpen>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				expect(screen.getByRole('listbox')).not.toBe(null);

				const hiddenInput = screen.queryByRole('textbox', { hidden: true });
				fireEvent.input(hiddenInput!, { target: { value: 'apple' } });

				await flushMicrotasks();

				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			it.skipIf(isJSDOM)(
				'highlights and scrolls the selected item into view on first open (no items prop)',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());

					const { user } = await render(
						svelte`
            	<Combobox.Root defaultValue="banana">
            		<Combobox.Input data-testid="input" />
            		<Combobox.Portal>
            			<Combobox.Positioner>
            				<Combobox.Popup>
            					<Combobox.List>
            						<Combobox.Item value="apple">apple</Combobox.Item>
            						<Combobox.Item value="banana">banana</Combobox.Item>
            						<Combobox.Item value="cherry">cherry</Combobox.Item>
            					</Combobox.List>
            				</Combobox.Popup>
            			</Combobox.Positioner>
            		</Combobox.Portal>
            	</Combobox.Root>
            `,
					);

					const input = screen.getByTestId('input');
					await user.click(input);

					const selectedItem = await screen.findByRole('option', { name: 'banana' });
					await waitFor(() => {
						expect(selectedItem).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(input).toHaveAttribute('aria-activedescendant', selectedItem.id);
					});
					await waitFor(() => {
						expect(scrollIntoView.mock.contexts).toEqual([selectedItem]);
					});
					expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
				},
			);

			it.skipIf(isJSDOM)(
				'highlights and scrolls the selected item into view on mount when inline (items prop)',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());

					await render(
						svelte`
            	<Combobox.Root items={['apple', 'banana', 'cherry']} inline open defaultValue="banana">
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
					);

					const input = screen.getByTestId('input');
					const selectedItem = await screen.findByRole('option', { name: 'banana' });

					await waitFor(() => {
						expect(selectedItem).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(input).toHaveAttribute('aria-activedescendant', selectedItem.id);
					});
					await waitFor(() => {
						expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
					});
				},
			);

			it.skipIf(isJSDOM)(
				'does not restore the initial highlight after focus leaves an inline input (items prop)',
				async () => {
					const App = svelte`
          	<script lang="ts">
          		let value = $state.raw<string | null>('banana');
          		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
          	</script>
          	<Combobox.Root items={['apple', 'banana', 'cherry']} inline open value={value} onValueChange={setValue}>
          		<Combobox.Input data-testid="input" />
          		<button type="button" onclick={() => setValue('cherry')}>Change value</button>
          		<Combobox.List>
          			{#snippet item(item: string)}
          				<Combobox.Item value={item}>
          					{item}
          				</Combobox.Item>
          			{/snippet}
          		</Combobox.List>
          	</Combobox.Root>
          `;

					const { user } = await render(App);
					const input = screen.getByTestId('input');
					const banana = await screen.findByRole('option', { name: 'banana' });

					await waitFor(() => {
						expect(banana).toHaveAttribute('data-highlighted');
					});

					await user.click(input);
					await user.click(screen.getByRole('button', { name: 'Change value' }));

					await waitFor(() => {
						expect(input).not.toHaveAttribute('aria-activedescendant');
					});
					expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
						'data-highlighted',
					);
				},
			);

			it.skipIf(isJSDOM)(
				'does not apply the initial highlight when a selection resolves after blur (items prop)',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());

					const App = svelte`
          	<script lang="ts">
          		let value = $state.raw<string | null>(null);
          		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
          	</script>
          	<Combobox.Root items={['apple', 'banana', 'cherry']} inline open value={value} onValueChange={setValue}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.List>
          			{#snippet item(item: string)}
          				<Combobox.Item value={item}>
          					{item}
          				</Combobox.Item>
          			{/snippet}
          		</Combobox.List>
          	</Combobox.Root>
          	<button type="button">Blur target</button>
          	<button type="button" onclick={() => setValue('banana')}>Resolve selection</button>
          `;

					const { user } = await render(App);
					const input = screen.getByTestId('input');

					await user.click(input);
					await user.click(screen.getByRole('button', { name: 'Blur target' }));
					await user.click(screen.getByRole('button', { name: 'Resolve selection' }));

					const selectedItem = screen.getByRole('option', { name: 'banana' });
					expect(selectedItem).not.toHaveAttribute('data-highlighted');
					expect(input).not.toHaveAttribute('aria-activedescendant');
					expect(scrollIntoView).not.toHaveBeenCalled();
				},
			);

			it.skipIf(isJSDOM)(
				'does not snap the highlight to a stale index while filtering an inline list (items prop)',
				async () => {
					// The selected item survives filtering but shifts index: `banana` is at unfiltered
					// index 1, but after typing `b` the visible list is `[banana, blueberry]` so index 1
					// is `blueberry`. Recomputing the frozen selected index against the unfiltered list
					// would highlight `blueberry`.
					const { user } = await render(
						svelte`
            	<Combobox.Root items={['apple', 'banana', 'blueberry', 'cherry']} inline open defaultValue="banana">
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
					);

					const input = screen.getByTestId('input');
					const banana = await screen.findByRole('option', { name: 'banana' });
					await waitFor(() => {
						expect(banana).toHaveAttribute('data-highlighted');
					});

					await user.click(input);
					await user.keyboard('b');

					await waitFor(() => {
						expect(screen.queryByRole('option', { name: 'cherry' })).toBe(null);
					});

					// Typing without `autoHighlight` clears the highlight; it must not be re-derived from
					// a stale unfiltered index onto a different item.
					expect(input).not.toHaveAttribute('aria-activedescendant');
					expect(screen.getByRole('option', { name: 'blueberry' })).not.toHaveAttribute(
						'data-highlighted',
					);
				},
			);

			it.skipIf(isJSDOM)(
				'does not transfer a stale highlight when clearing an inline list without a selection (items prop)',
				async () => {
					const { user } = await render(
						svelte`
            	<Combobox.Root items={['apple', 'banana', 'blueberry', 'cherry']} inline open>
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
					);

					const input = screen.getByTestId('input');
					await user.type(input, 'b');
					await user.keyboard('{ArrowDown}{ArrowDown}');

					const blueberry = screen.getByRole('option', { name: 'blueberry' });
					await waitFor(() => {
						expect(blueberry).toHaveAttribute('data-highlighted');
					});

					await user.clear(input);

					expect(input).not.toHaveAttribute('aria-activedescendant');
					expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
						'data-highlighted',
					);
				},
			);

			// DIVERGENCE: `inputValue` is bindable. A parent that passes `inputValue` without binding it and
			// ignores `onInputValueChange` cannot be told apart from one that wants the change, so the
			// clear is written back. Base UI keeps the prop at `b`.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('waits for a controlled query clear to commit before restoring the selection (items prop)', async () => {
				const App = svelte`
          	<script lang="ts">
          		let { ClearActiveIndexButton } = $props();
          		let _reduced = $state.raw(0);
          		const forceRender = (action?: any) => { _reduced = ((count) => count + 1)(_reduced, action); };
          	</script>
          	<Combobox.Root items={['apple', 'banana', 'blueberry', 'cherry']} defaultValue="banana" inputValue="b" onInputValueChange={() => {}} defaultOpen>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.Input data-testid="input" />
          					<ClearActiveIndexButton />
          					<button type="button" onclick={forceRender}>Rerender</button>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `;

				const { user } = await render(App, { props: { ClearActiveIndexButton } });
				const input = screen.getByTestId('input');
				const banana = await screen.findByRole('option', { name: 'banana' });

				await user.click(screen.getByRole('button', { name: 'Clear highlight' }));
				expect(input).not.toHaveAttribute('aria-activedescendant');
				expect(banana).not.toHaveAttribute('data-highlighted');

				await user.clear(input);
				expect(input).toHaveValue('b');
				expect(banana).not.toHaveAttribute('data-highlighted');

				await user.click(screen.getByRole('button', { name: 'Rerender' }));
				expect(input).not.toHaveAttribute('aria-activedescendant');
				expect(banana).not.toHaveAttribute('data-highlighted');
			});

			it.skipIf(isJSDOM)(
				'highlights the first selected item on mount and keeps the highlight when toggling in a multiple inline list (items prop)',
				async () => {
					const { user } = await render(
						svelte`
            	<Combobox.Root items={['apple', 'banana', 'cherry', 'date', 'elderberry']} inline open multiple defaultValue={['apple', 'date']}>
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
					);

					const input = screen.getByTestId('input');
					const date = await screen.findByRole('option', { name: 'date' });
					const apple = screen.getByRole('option', { name: 'apple' });

					// Initial highlight follows the first selected value in rendered order.
					await waitFor(() => {
						expect(apple).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(input).toHaveAttribute('aria-activedescendant', apple.id);
					});

					// Deselecting must not jump the highlight (and scroll) to the other selected item.
					await user.click(date);

					await waitFor(() => {
						expect(date).toHaveAttribute('aria-selected', 'false');
					});
					expect(apple).not.toHaveAttribute('data-highlighted');
					expect(input).not.toHaveAttribute('aria-activedescendant', apple.id);
				},
			);

			it.skipIf(isJSDOM)(
				'does not highlight a non-selected item when an initial input value pre-filters the inline list (items prop)',
				async () => {
					// The selected value is filtered out by the initial input value, but its unfiltered
					// index stays in range of the filtered list. Resolving that index against the
					// unfiltered list would highlight whichever item now occupies that slot.
					await render(
						svelte`
            	<Combobox.Root items={['b0', 'sel', 'b1', 'b2', 'b3']} inline open defaultValue="sel" defaultInputValue="b">
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
					);

					const input = screen.getByTestId('input');
					const b1 = await screen.findByRole('option', { name: 'b1' });
					await waitFor(() => {
						expect(screen.queryByRole('option', { name: 'sel' })).toBe(null);
					});

					expect(b1).not.toHaveAttribute('data-highlighted');
					expect(input).not.toHaveAttribute('aria-activedescendant');
				},
			);

			it.skipIf(isJSDOM)(
				'does not replace a pointer highlight when the initial selection resolves after mount (items prop)',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());

					const { setProps, user } = await render(
						svelte`
            	<script lang="ts">let { items } = $props();</script>
            	<Combobox.Root {items} inline open defaultValue="banana">
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
						{ props: { items: ['apple', 'cherry'] } },
					);

					const input = screen.getByTestId('input');
					const apple = await screen.findByRole('option', { name: 'apple' });
					await user.hover(apple);

					await waitFor(() => {
						expect(apple).toHaveAttribute('data-highlighted');
					});

					await setProps({ items: ['apple', 'banana', 'cherry'] });
					await act(async () => {
						await new Promise<void>((resolve) => {
							requestAnimationFrame(() => resolve());
						});
					});

					expect(apple).toHaveAttribute('data-highlighted');
					expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
						'data-highlighted',
					);
					expect(input).toHaveAttribute('aria-activedescendant', apple.id);
					expect(scrollIntoView).not.toHaveBeenCalled();
				},
			);

			it.skipIf(isJSDOM)(
				'does not restore the initial highlight after pointer navigation is cleared (items prop)',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());

					const { setProps, user } = await render(
						svelte`
            	<script lang="ts">let { items } = $props();</script>
            	<Combobox.Root {items} inline open defaultValue="banana">
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#snippet item(item: string)}
            				<Combobox.Item value={item}>
            					{item}
            				</Combobox.Item>
            			{/snippet}
            		</Combobox.List>
            	</Combobox.Root>
            `,
						{ props: { items: ['apple', 'cherry'] } },
					);

					const input = screen.getByTestId('input');
					const apple = await screen.findByRole('option', { name: 'apple' });
					await user.hover(apple);

					await waitFor(() => {
						expect(apple).toHaveAttribute('data-highlighted');
					});

					await user.unhover(apple);
					await waitFor(() => {
						expect(apple).not.toHaveAttribute('data-highlighted');
					});

					scrollIntoView.mockClear();
					await setProps({ items: ['apple', 'banana', 'cherry'] });

					expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
						'data-highlighted',
					);
					expect(input).not.toHaveAttribute('aria-activedescendant');
					expect(scrollIntoView).not.toHaveBeenCalled();
				},
			);

			it.skipIf(isJSDOM)(
				'emits the selected item index to onItemHighlighted on mount when inline and virtualized (items prop)',
				async () => {
					const onItemHighlighted = vi.fn();
					const items = Array.from({ length: 50 }, (_, index) => `item-${index}`);

					await render(
						svelte`
            	<script lang="ts"> let { items, onItemHighlighted } = $props(); </script>
            	<Combobox.Root items={items} inline open virtualized defaultValue="item-30" onItemHighlighted={onItemHighlighted}>
            		<Combobox.Input data-testid="input" />
            		<Combobox.List>
            			{#each items as item, index (item)}
            				<Combobox.Item value={item} index={index}>
            					{item}
            				</Combobox.Item>
            			{/each}
            		</Combobox.List>
            	</Combobox.Root>
            `,
						{ props: { items, onItemHighlighted } },
					);

					await waitFor(() => {
						expect(onItemHighlighted).toHaveBeenCalledWith(
							'item-30',
							expect.objectContaining({ index: 30 }),
						);
					});
				},
			);

			it.skipIf(isJSDOM)(
				'restores the highlight and scroll to the selected item when the query is cleared',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());

					const { user } = await render(
						svelte`
            	<Combobox.Root items={['apple', 'banana', 'cherry']} defaultValue="banana">
            		<Combobox.Trigger data-testid="trigger">
            			<Combobox.Value />
            		</Combobox.Trigger>
            		<Combobox.Portal>
            			<Combobox.Positioner>
            				<Combobox.Popup>
            					<Combobox.Input data-testid="input" />
            					<Combobox.List>
            						{#snippet item(item: string)}
            							<Combobox.Item value={item}>
            								{item}
            							</Combobox.Item>
            						{/snippet}
            					</Combobox.List>
            				</Combobox.Popup>
            			</Combobox.Positioner>
            		</Combobox.Portal>
            	</Combobox.Root>
            `,
					);

					await user.click(screen.getByTestId('trigger'));
					const input = await screen.findByTestId('input');

					// Move the highlight away from the selected item by filtering.
					await user.type(input, 'cherry');
					await waitFor(() => {
						expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
					});

					scrollIntoView.mockClear();

					// Clearing the query should restore the highlight to the selected item.
					await user.clear(input);

					const selectedItem = await screen.findByRole('option', { name: 'banana' });
					await waitFor(() => {
						expect(selectedItem).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(input).toHaveAttribute('aria-activedescendant', selectedItem.id);
					});
					await waitFor(() => {
						expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
					});
				},
			);

			it.skipIf(isJSDOM)(
				'restores the selected direct item after its registration index changes',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi
						.spyOn(HTMLElement.prototype, 'scrollIntoView')
						.mockImplementation(() => {});
					onTestFinished(() => scrollIntoView.mockRestore());

					const onItemHighlighted = vi.fn();

					const App = svelte`
          	<script lang="ts">
          		let { onItemHighlighted } = $props();
          		let query = $state.raw('');
          		const setQuery = (next: any) => { query = typeof next === 'function' ? next(query) : next; };
          		const visibleItems = $derived(query ? ['cherry'] : ['apple', 'banana', 'cherry']);
          	</script>
          	<Combobox.Root onInputValueChange={setQuery} defaultValue="banana" defaultOpen autoHighlight onItemHighlighted={onItemHighlighted}>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.Input data-testid="input" />
          					<Combobox.List>
          						{#each visibleItems as item (item)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/each}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `;

					const { user } = await render(App, { props: { onItemHighlighted } });
					const input = screen.getByTestId('input');

					await user.type(input, 'c');
					const cherry = await screen.findByRole('option', { name: 'cherry' });
					fireEvent.mouseMove(cherry, { pointerType: 'mouse' });
					await waitFor(() => expect(cherry).toHaveAttribute('data-highlighted'));
					await act(async () => new Promise(requestAnimationFrame));

					scrollIntoView.mockClear();
					onItemHighlighted.mockClear();
					await user.clear(input);

					const banana = await screen.findByRole('option', { name: 'banana' });
					await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
					await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', banana.id));
					// Interim registrations may scroll transiently before paint; the final scroll
					// must land on the restored selected item.
					await waitFor(() => expect(scrollIntoView.mock.contexts.at(-1)).toBe(banana));
					expect(scrollIntoView.mock.lastCall).toEqual([{ block: 'nearest', inline: 'nearest' }]);
					expect(onItemHighlighted.mock.lastCall?.[0]).toBe('banana');

					// The restore must never report an item at an index it does not occupy: the
					// re-mounted items publish their real indices a commit later, so reading the
					// registry too early pairs the selected item with a stale index.
					const positions: Record<string, number> = { apple: 0, banana: 1, cherry: 2 };
					const inconsistent = onItemHighlighted.mock.calls
						.filter(([item]) => item != null)
						.filter(([item, details]) => positions[item] !== details.index)
						.map(([item, details]) => `${item}@${details.index}`);
					expect(inconsistent).toEqual([]);
				},
			);

			// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. A function
			// binding whose setter does nothing keeps the parent's value, as Base UI keeps a controlled prop.
			it('does not navigate kept-mounted items while controlled closed', async () => {
				const { user } = await render(
					svelte`
          	<script lang="ts"> let { ActiveIndexProbe } = $props(); </script>
          	<Combobox.Root items={['apple', 'banana']} bind:open={() => false, () => {}} autoHighlight>
          		<Combobox.Input data-testid="input" />
          		<ActiveIndexProbe />
          		<Combobox.Portal keepMounted>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { ActiveIndexProbe } },
				);

				await user.type(screen.getByTestId('input'), 'banana');

				expect(screen.getByTestId('active-index')).toHaveTextContent('null');
				expect(screen.getByTestId('input')).not.toHaveAttribute('aria-activedescendant');
			});

			// DIVERGENCE: `value` is bindable, so clearing the input writes `null` back to the unbound prop
			// and the selection is gone when the query clears. Base UI keeps the prop at `banana`.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('restores the selected item with the input outside the popup', async () => {
				const { user } = await render(
					svelte`
          	<Combobox.Root items={['apple', 'banana', 'cherry']} value="banana" defaultOpen>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const input = screen.getByTestId('input');
				await user.type(input, 'cherry');
				await waitFor(() => expect(screen.queryByRole('option', { name: 'banana' })).toBe(null));

				await user.clear(input);

				const banana = await screen.findByRole('option', { name: 'banana' });
				await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
				expect(input).toHaveAttribute('aria-activedescendant', banana.id);
			});

			it.skipIf(isJSDOM)(
				'scrolls to programmatic highlights after the filtered list changes',
				async () => {
					const items = Array.from(
						{ length: 200 },
						(_, index) => `item-${String(index).padStart(3, '0')}`,
					);
					const { user } = await render(
						svelte`
            	<script lang="ts"> let { items } = $props(); </script>
            	<Combobox.Root items={items} defaultValue="item-180" autoHighlight>
            		<Combobox.Trigger data-testid="trigger">
            			<Combobox.Value />
            		</Combobox.Trigger>
            		<Combobox.Portal>
            			<Combobox.Positioner>
            				<Combobox.Popup>
            					<Combobox.Input data-testid="input" />
            					<Combobox.List data-testid="list" style={{ maxHeight: 100, overflow: 'auto' }}>
            						{#snippet item(item: string)}
            							<Combobox.Item value={item}>
            								{item}
            							</Combobox.Item>
            						{/snippet}
            					</Combobox.List>
            				</Combobox.Popup>
            			</Combobox.Positioner>
            		</Combobox.Portal>
            	</Combobox.Root>
            `,
						{ props: { items } },
					);

					await user.click(screen.getByTestId('trigger'));
					const input = await screen.findByTestId('input');
					const list = screen.getByTestId('list');
					list.scrollTop = list.scrollHeight;

					await user.type(input, '9');

					const firstMatch = await screen.findByRole('option', { name: 'item-009' });
					await waitFor(() => {
						expect(firstMatch).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(list.scrollTop).toBe(0);
					});

					list.scrollTop = list.scrollHeight;
					await user.clear(input);

					const selectedItem = await screen.findByRole('option', { name: 'item-180' });
					await waitFor(() => {
						expect(selectedItem).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						const listRect = list.getBoundingClientRect();
						const selectedRect = selectedItem.getBoundingClientRect();
						expect(selectedRect.top >= listRect.top && selectedRect.bottom <= listRect.bottom).toBe(
							true,
						);
					});
				},
			);

			it('restores the selected item instead of the first item when clearing with autoHighlight', async () => {
				const { user } = await render(
					svelte`
          	<Combobox.Root items={['apple', 'banana', 'cherry']} defaultValue="banana" autoHighlight>
          		<Combobox.Trigger data-testid="trigger">
          			<Combobox.Value />
          		</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.Input data-testid="input" />
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');

				// With autoHighlight, filtering strongly highlights the first match.
				await user.type(input, 'a');
				const appleItem = await screen.findByRole('option', { name: 'apple' });
				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});

				// Clearing should return the highlight to the selected item, not the first item.
				await user.clear(input);

				const bananaItem = await screen.findByRole('option', { name: 'banana' });
				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('data-highlighted');
				});
				expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('emits onItemHighlighted for the selected item when the query is cleared', async () => {
				const onItemHighlighted = vi.fn();

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
          	<Combobox.Root items={['apple', 'banana', 'cherry']} defaultValue="banana" onItemHighlighted={onItemHighlighted}>
          		<Combobox.Trigger data-testid="trigger">
          			<Combobox.Value />
          		</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.Input data-testid="input" />
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { onItemHighlighted } },
				);

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');

				await user.type(input, 'cherry');
				onItemHighlighted.mockClear();

				await user.clear(input);

				// The consumer receives a programmatic (`none`) highlight for the selected item,
				// which virtualized lists rely on to scroll it into view.
				await waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						'banana',
						expect.objectContaining({ reason: REASONS.none, index: 1 }),
					);
				});
			});

			it.skipIf(isJSDOM)(
				'restores the selected item through an externally virtualized list',
				async () => {
					const items = Array.from(
						{ length: 100 },
						(_, index) => `item-${String(index).padStart(3, '0')}`,
					);
					const scrollToIndex = vi.fn();

					const VirtualizedItems = svelte`
          	<script lang="ts">
          		import { Combobox } from '../../../src/index.js';
          		let { items, ...props } = $props();
          		const { windowStart, setWindowStart } = $derived(props);
          		const filteredItemsContext = Combobox.useFilteredItems<string>();
          		const filteredItems = $derived(filteredItemsContext.filteredItems);
          		$effect(() => {
          		if (filteredItems.length < items.length) {
          		setWindowStart(0);
          		}
          		});
          	</script>
          	{#each filteredItems.slice(windowStart, windowStart + 10) as item, offset (item)}
          		<Combobox.Item value={item} index={windowStart + offset}>
          			{item}
          		</Combobox.Item>
          	{/each}
          `;

					const App = svelte`
          	<script lang="ts">
          		let { items, scrollToIndex, VirtualizedItems } = $props();
          		let windowStart = $state.raw(80);
          		const setWindowStart = (next: any) => { windowStart = typeof next === 'function' ? next(windowStart) : next; };
          	</script>
          	<Combobox.Root items={items} defaultValue="item-080" virtualized onItemHighlighted={(item, { index }) => {
                  if (item) {
                    scrollToIndex(index);
                    queueMicrotask(() => setWindowStart(index));
                  }
                }}>
          		<Combobox.Trigger data-testid="trigger">
          			<Combobox.Value />
          		</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.Input data-testid="input" />
          					<Combobox.List>
          						<VirtualizedItems windowStart={windowStart} setWindowStart={setWindowStart} {items} />
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `;

					const { user } = await render(App, {
						props: { items, scrollToIndex, VirtualizedItems },
					});
					await user.click(screen.getByTestId('trigger'));
					const input = await screen.findByTestId('input');

					await user.type(input, 'item-000');
					await screen.findByRole('option', { name: 'item-000' });
					scrollToIndex.mockClear();

					await user.clear(input);

					await waitFor(() => {
						expect(scrollToIndex).toHaveBeenCalledWith(80);
					});
					const selectedItem = await screen.findByRole('option', { name: 'item-080' });
					await waitFor(() => {
						expect(selectedItem).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(input).toHaveAttribute('aria-activedescendant', selectedItem.id);
					});
				},
			);

			it('consumes a query-clear restore when the selected item is absent', async () => {
				const onItemHighlighted = vi.fn();
				const App = svelte`
        	<script lang="ts">
        		let { onItemHighlighted, ActiveIndexProbe } = $props();
        		let inputValue = $state.raw('');
        		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
        		let includeSelected = $state.raw(true);
        		const setIncludeSelected = (next: any) => { includeSelected = typeof next === 'function' ? next(includeSelected) : next; };
        		const visibleItems = $derived.by(() => {
        			if (inputValue) {
        				return ['apple'];
        			}
        			if (includeSelected) {
        				return ['apple', 'banana', 'cherry'];
        			}
        			return ['apple', 'cherry'];
        		});
        	</script>
        	<Combobox.Root inputValue={inputValue} onInputValueChange={setInputValue} defaultValue="banana" defaultOpen autoHighlight onItemHighlighted={onItemHighlighted}>
        		<ActiveIndexProbe />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<button type="button" onclick={() => setIncludeSelected(false)}>Remove selected item</button>
        					<Combobox.List>
        						{#each visibleItems as item (item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/each}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(App, { props: { onItemHighlighted, ActiveIndexProbe } });
				const input = screen.getByTestId('input');
				await user.type(input, 'a');
				await waitFor(() => {
					expect(screen.getByTestId('active-index')).toHaveTextContent('0');
				});

				fireEvent.click(screen.getByRole('button', { name: 'Remove selected item' }));
				onItemHighlighted.mockClear();
				await user.clear(input);
				await waitFor(() => {
					expect(screen.getAllByRole('option')).toHaveLength(2);
				});
				expect(screen.getByTestId('active-index')).toHaveTextContent('null');
				expect(onItemHighlighted.mock.calls.some(([item]) => item === 'banana')).toBe(false);
			});

			it('clears selectedIndex when the value is cleared externally while closed (no items prop)', async () => {
				const App = svelte`
        	<script lang="ts">
        		let { SelectedIndexProbe } = $props();
        		let value = $state.raw<string | null>('banana');
        		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
        	</script>
        	<div>
        		<Combobox.Root value={value} onValueChange={setValue}>
        			<Combobox.Input data-testid="input" />
        			<SelectedIndexProbe />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="apple">apple</Combobox.Item>
        							<Combobox.Item value="banana">banana</Combobox.Item>
        							<Combobox.Item value="cherry">cherry</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<button type="button" data-testid="external-clear" onclick={() => setValue(null)}>Clear</button>
        	</div>
        `;

				const { user } = await render(App, { props: { SelectedIndexProbe } });

				const input = screen.getByTestId('input');

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('1');
				});

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				await user.click(screen.getByTestId('external-clear'));
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('null');
				});

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);

				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
				expect(input).not.toHaveAttribute('aria-activedescendant');
			});

			it('clears selectedIndex when the value is set to an unmatched value while closed (no items prop)', async () => {
				const App = svelte`
        	<script lang="ts">
        		let { SelectedIndexProbe } = $props();
        		let value = $state.raw<string | null>('banana');
        		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
        	</script>
        	<div>
        		<Combobox.Root value={value} onValueChange={setValue}>
        			<Combobox.Input data-testid="input" />
        			<SelectedIndexProbe />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="apple">apple</Combobox.Item>
        							<Combobox.Item value="banana">banana</Combobox.Item>
        							<Combobox.Item value="cherry">cherry</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<button type="button" data-testid="external-set" onclick={() => setValue('dragonfruit')}>Set</button>
        	</div>
        `;

				const { user } = await render(App, { props: { SelectedIndexProbe } });

				const input = screen.getByTestId('input');

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('1');
				});

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				await user.click(screen.getByTestId('external-set'));
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('null');
				});

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);

				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
				expect(input).not.toHaveAttribute('aria-activedescendant');
			});

			it('registers selectedIndex before opening with a keepMounted portal (no items prop)', async () => {
				const App = svelte`
        	<script lang="ts">
        		let { SelectedIndexProbe } = $props();
        	</script>
        	<Combobox.Root defaultValue="banana">
        		<Combobox.Input data-testid="input" />
        		<SelectedIndexProbe />
        		<Combobox.Portal keepMounted>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        						<Combobox.Item value="cherry">cherry</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				await render(App, { props: { SelectedIndexProbe } });

				// The portal mounts its children in a second commit, so the index is
				// asserted by the mounted item itself while still closed.
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('1');
				});
			});

			it('does not highlight the previous item after the value changes while open (no items prop)', async () => {
				const onItemHighlighted = vi.fn();

				const App = svelte`
        	<script lang="ts">
        		let { onItemHighlighted, SelectedIndexProbe } = $props();
        		let value = $state.raw<string | null>('banana');
        		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
        	</script>
        	<div>
        		<Combobox.Root value={value} onValueChange={setValue} onItemHighlighted={onItemHighlighted}>
        			<Combobox.Input data-testid="input" />
        			<SelectedIndexProbe />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="apple">apple</Combobox.Item>
        							<Combobox.Item value="banana">banana</Combobox.Item>
        							<Combobox.Item value="cherry">cherry</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<button type="button" data-testid="external-set" onclick={() => setValue('cherry')}>Set</button>
        	</div>
        `;

				const { user } = await render(App, { props: { onItemHighlighted, SelectedIndexProbe } });

				const input = screen.getByTestId('input');

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('1');
				});

				// Change the value externally while the popup is open. `fireEvent` avoids the
				// outside-press dismiss a real pointer interaction would trigger.
				fireEvent.click(screen.getByTestId('external-set'));
				await flushMicrotasks();
				expect(screen.getByRole('listbox')).not.toBe(null);

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});
				// Closing reconciles the index to the new selection (cherry).
				expect(screen.getByTestId('selected-index').textContent).toBe('2');

				onItemHighlighted.mockClear();
				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);

				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'cherry' })).toHaveAttribute(
						'data-highlighted',
					);
				});
				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
				expect(
					onItemHighlighted.mock.calls.some(([highlightedValue]) => highlightedValue === 'banana'),
				).toBe(false);
			});

			it('re-highlights the selection on reopen when the value object is recreated with equal contents (no items prop)', async () => {
				const onItemHighlighted = vi.fn();
				const apple = { id: 1, label: 'apple' };
				const banana = { id: 2, label: 'banana' };
				const cherry = { id: 3, label: 'cherry' };
				const isItemEqualToValue = (a: any, b: any) => a.id === b.id;

				const App = svelte`
        	<script lang="ts">
        		let { isItemEqualToValue, onItemHighlighted, apple, banana, cherry } = $props();
        		let _reduced = $state.raw(0);
        		const force = (action?: any) => { _reduced = ((x) => x + 1)(_reduced, action); };
        		const value = $derived({ id: 2, label: 'banana' });
        	</script>
        	<div>
        		<Combobox.Root value={value} isItemEqualToValue={isItemEqualToValue} onItemHighlighted={onItemHighlighted} itemToStringLabel={(v: any) => v.label}>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value={apple}>apple</Combobox.Item>
        							<Combobox.Item value={banana}>banana</Combobox.Item>
        							<Combobox.Item value={cherry}>cherry</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<button type="button" data-testid="force" onclick={force}>force</button>
        	</div>
        `;

				const { user } = await render(App, {
					props: { isItemEqualToValue, onItemHighlighted, apple, banana, cherry },
				});
				const input = screen.getByTestId('input');

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);
				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'banana' })).toHaveAttribute(
						'data-highlighted',
					);
				});

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				// Rerender while closed so the value object is recreated with the same id.
				fireEvent.click(screen.getByTestId('force'));
				await flushMicrotasks();

				onItemHighlighted.mockClear();
				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);
				await flushMicrotasks();

				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'banana' })).toHaveAttribute(
						'data-highlighted',
					);
				});
				expect(
					onItemHighlighted.mock.calls.some(([v]) => v && v.id !== undefined && v.id !== 2),
				).toBe(false);
			});
		});

		describe('multiple', () => {
			it('should handle multiple selection', async () => {
				const handleValueChange = vi.fn();

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { handleValueChange } = $props(); </script>
          	<Combobox.Root multiple onValueChange={handleValueChange}>
          		<Combobox.Input />
          		<Combobox.List>
          			<Combobox.Item value="a">a</Combobox.Item>
          			<Combobox.Item value="b">b</Combobox.Item>
          			<Combobox.Item value="c">c</Combobox.Item>
          		</Combobox.List>
          	</Combobox.Root>
          `,
					{ props: { handleValueChange } },
				);

				const optionA = screen.getByRole('option', { name: 'a' });
				await user.click(optionA);

				expect(handleValueChange.mock.calls.length).toBe(1);
				expect(handleValueChange.mock.calls[0][0]).toEqual(['a']);

				const optionB = screen.getByRole('option', { name: 'b' });
				await user.click(optionB);

				expect(handleValueChange.mock.calls.length).toBe(2);
				expect(handleValueChange.mock.calls[1][0]).toEqual(['a', 'b']);
			});

			it('opens with an empty input and highlights the first selected item (input inside popup)', async () => {
				const onItemHighlighted = vi.fn();
				const { user } = await render(MultiplePopupCombobox, {
					props: { onItemHighlighted: onItemHighlighted, ActiveIndexProbe },
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				const appleItem = screen.getByRole('option', { name: 'apple' });
				const bananaItem = screen.getByRole('option', { name: 'banana' });

				expect(input).toHaveValue('');
				expect(appleItem).toHaveAttribute('aria-selected', 'true');
				expect(bananaItem).toHaveAttribute('aria-selected', 'true');
				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
				});
				await waitFor(() => {
					expect(screen.getByTestId('active-index')).toHaveTextContent('0');
				});
				await waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						'apple',
						expect.objectContaining({ reason: REASONS.none, index: 0 }),
					);
				});
			});

			it('anchors the highlight to the first selected item in rendered order regardless of value order', async () => {
				// `apple` renders first but sits in the middle of the value array, so neither end of
				// that array points at it and only the rendered order does.
				const { user } = await render(MultiplePopupCombobox, {
					props: { defaultValue: ['banana', 'apple', 'cherry'], ActiveIndexProbe },
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				const appleItem = screen.getByRole('option', { name: 'apple' });

				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
				});
				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
				expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('anchors the highlight to the first selected item with individually rendered items', async () => {
				const { user } = await render(
					svelte`
          	<Combobox.Root multiple defaultValue={['banana', 'apple', 'cherry']}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#each ['apple', 'banana', 'cherry'] as item (item)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/each}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const input = screen.getByTestId('input');
				await user.click(input);
				const appleItem = await screen.findByRole('option', { name: 'apple' });

				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
				});
				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
				expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('anchors to the first selected item in rendered order across groups', async () => {
				// `spinach` renders first but is not the last value, so anchoring to the rendered order
				// and anchoring to the end of the value array give different answers.
				const { user } = await render(
					svelte`
          	<Combobox.Root multiple defaultValue={['spinach', 'plum']}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						<Combobox.Group>
          							<Combobox.GroupLabel>Vegetables</Combobox.GroupLabel>
          							<Combobox.Item value="artichoke">artichoke</Combobox.Item>
          							<Combobox.Item value="spinach">spinach</Combobox.Item>
          						</Combobox.Group>
          						<Combobox.Group>
          							<Combobox.GroupLabel>Fruits</Combobox.GroupLabel>
          							<Combobox.Item value="apple">apple</Combobox.Item>
          							<Combobox.Item value="plum">plum</Combobox.Item>
          						</Combobox.Group>
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const input = screen.getByTestId('input');
				await user.click(input);

				const spinachItem = await screen.findByRole('option', { name: 'spinach' });
				await waitFor(() => {
					expect(spinachItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', spinachItem.id);
				});
				expect(screen.getByRole('option', { name: 'plum' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			// DIVERGENCE: `value` is bindable. A parent that passes `value` without binding it and ignores
			// `onValueChange` cannot be told apart from one that wants the change, so the selection is written
			// back. Base UI keeps the prop until the parent updates it.
			// oxlint-disable-next-line vitest/no-disabled-tests
			it.skip('keeps the highlight on an item a controlled value refused to select', async () => {
				// A controlled consumer may decline the change without calling `cancel()`. The query
				// still clears, and the highlight stays on the item that was pressed, matching what
				// happens when the same item is pressed without a query active.
				const App = svelte`
        	<script lang="ts">
        		let value = $state.raw(['apple']);
        	</script>
        	<Combobox.Root items={['apple', 'banana', 'cherry']} multiple value={value} onValueChange={() => {}}>
        		<Combobox.Trigger data-testid="trigger">
        			<Combobox.Value />
        		</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(App);

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');

				await user.type(input, 'banana');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
				});

				await user.click(screen.getByRole('option', { name: 'banana' }));
				await waitFor(() => {
					expect(input).toHaveValue('');
				});

				const bananaItem = await screen.findByRole('option', { name: 'banana' });
				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('data-highlighted');
				});
				expect(bananaItem).toHaveAttribute('aria-selected', 'false');
				expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('anchors to the first selected item when opened with the keyboard', async () => {
				const { user } = await render(MultiplePopupCombobox, {
					props: { defaultValue: ['banana', 'cherry'], ActiveIndexProbe },
				});

				const trigger = screen.getByTestId('trigger');
				await user.keyboard('{Tab}');
				expect(trigger).toHaveFocus();
				await user.keyboard('{ArrowDown}');

				const bananaItem = await screen.findByRole('option', { name: 'banana' });
				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('data-highlighted');
				});
				expect(screen.getByRole('option', { name: 'cherry' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('continues arrow navigation from the anchor rather than the top of the list', async () => {
				const { user } = await render(MultiplePopupCombobox, {
					props: { defaultValue: ['banana', 'cherry'], ActiveIndexProbe },
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				// Focus reaches the input asynchronously. Keys sent before it lands are lost.
				await waitFor(() => {
					expect(input).toHaveFocus();
				});
				const bananaItem = await screen.findByRole('option', { name: 'banana' });
				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('data-highlighted');
				});

				// The next item after the anchor, not `apple` at the top.
				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'cherry' })).toHaveAttribute(
						'data-highlighted',
					);
				});

				await user.keyboard('{ArrowUp}');
				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('data-highlighted');
				});
			});

			it('keeps the toggled item highlighted when selecting with the keyboard while filtering', async () => {
				const { user } = await render(MultiplePopupCombobox, { props: { ActiveIndexProbe } });

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');

				await user.type(input, 'cherry');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
				});

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					expect(screen.getByRole('option', { name: 'cherry' })).toHaveAttribute(
						'data-highlighted',
					);
				});

				await user.keyboard('{Enter}');
				await waitFor(() => {
					expect(input).toHaveValue('');
				});

				const cherryItem = await screen.findByRole('option', { name: 'cherry' });
				await waitFor(() => {
					expect(cherryItem).toHaveAttribute('data-highlighted');
				});
				expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('moves the anchor when the anchor item value changes', async () => {
				const App = svelte`
        	<script lang="ts">
        		let { SelectedIndexProbe, ...props } = $props();
        	</script>
        	<Combobox.Root multiple defaultValue={['apple', 'cherry']}>
        		<Combobox.Input data-testid="input" />
        		<SelectedIndexProbe />
        		<Combobox.Portal keepMounted>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value={props.replaceApple ? 'date' : 'apple'}>
        							{#if props.replaceApple}
        								date
        							{:else}
        								apple
        							{/if}
        						</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        						<Combobox.Item value="cherry">cherry</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { setProps } = await render(App, {
					props: { SelectedIndexProbe, replaceApple: false },
				});

				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('0');
				});

				await setProps({ replaceApple: true });

				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('2');
				});
			});

			it('moves the anchor to the next selected item when the anchor item leaves the list', async () => {
				const App = svelte`
        	<script lang="ts">
        		let { SelectedIndexProbe, ...props } = $props();
        		const visible = $derived(props.hideApple ? ['banana', 'cherry'] : ['apple', 'banana', 'cherry']);
        	</script>
        	<Combobox.Root multiple defaultValue={['apple', 'cherry']}>
        		<Combobox.Input data-testid="input" />
        		<SelectedIndexProbe />
        		<Combobox.Portal keepMounted>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#each visible as item (item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/each}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { setProps } = await render(App, { props: { SelectedIndexProbe, hideApple: false } });

				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('0');
				});

				await setProps({ hideApple: true });

				// `banana` now occupies index 0 but is not selected, so `cherry` takes the anchor.
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('1');
				});
			});

			it('restores the anchor rather than the toggled item when deselecting while filtering', async () => {
				const { user } = await render(MultiplePopupCombobox, { props: { ActiveIndexProbe } });

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');

				await user.type(input, 'banana');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
				});

				await user.click(screen.getByRole('option', { name: 'banana' }));
				await waitFor(() => {
					expect(input).toHaveValue('');
				});

				const appleItem = await screen.findByRole('option', { name: 'apple' });
				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
				expect(screen.getByTestId('active-index')).toHaveTextContent('0');
			});

			it('restores the highlight to the first selected item when clearing (input inside popup)', async () => {
				const onItemHighlighted = vi.fn();
				const { user } = await render(MultiplePopupCombobox, {
					props: { onItemHighlighted: onItemHighlighted, ActiveIndexProbe },
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');

				await user.type(input, 'banana');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
				});

				onItemHighlighted.mockClear();
				await user.clear(input);

				const appleItem = await screen.findByRole('option', { name: 'apple' });
				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', appleItem.id);
				});
				await waitFor(() => {
					expect(screen.getByTestId('active-index')).toHaveTextContent('0');
				});
				await waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						'apple',
						expect.objectContaining({ reason: REASONS.none, index: 0 }),
					);
				});
				expect(onItemHighlighted).toHaveBeenCalledTimes(1);
			});

			it('keeps the popup open and highlights the newly selected item after clearing its query', async () => {
				const onItemHighlighted = vi.fn();
				const { user } = await render(MultiplePopupCombobox, {
					props: {
						defaultValue: ['apple'],
						onItemHighlighted: onItemHighlighted,
						ActiveIndexProbe,
					},
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				await user.type(input, 'cherry');
				const cherryItem = await screen.findByRole('option', { name: 'cherry' });

				onItemHighlighted.mockClear();
				await user.click(cherryItem);

				await waitFor(() => {
					expect(input).toHaveValue('');
				});
				expect(screen.getByRole('listbox')).not.toBe(null);
				expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
					'aria-selected',
					'true',
				);
				await waitFor(() => {
					expect(cherryItem).toHaveAttribute('aria-selected', 'true');
				});
				await waitFor(() => {
					expect(cherryItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', cherryItem.id);
				});
				await waitFor(() => {
					expect(screen.getByTestId('active-index')).toHaveTextContent('2');
				});
				await waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						'cherry',
						expect.objectContaining({ reason: REASONS.none, index: 2 }),
					);
				});
			});

			it('keeps the toggled item highlighted when deselecting a selected item', async () => {
				const { user } = await render(MultiplePopupCombobox, { props: { ActiveIndexProbe } });

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				const appleItem = screen.getByRole('option', { name: 'apple' });
				const bananaItem = screen.getByRole('option', { name: 'banana' });

				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				await user.click(bananaItem);

				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('aria-selected', 'false');
				});
				expect(screen.getByRole('listbox')).not.toBe(null);
				expect(appleItem).toHaveAttribute('aria-selected', 'true');
				expect(appleItem).not.toHaveAttribute('data-highlighted');
				expect(bananaItem).toHaveAttribute('data-highlighted');
				expect(input).toHaveAttribute('aria-activedescendant', bananaItem.id);
				expect(screen.getByTestId('active-index')).toHaveTextContent('1');
			});

			it('clears the highlight when filtering deselects the only selected item', async () => {
				const { user } = await render(MultiplePopupCombobox, {
					props: { defaultValue: ['banana'], ActiveIndexProbe },
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				await user.type(input, 'banana');
				const bananaItem = await screen.findByRole('option', { name: 'banana' });

				await user.click(bananaItem);

				await waitFor(() => {
					expect(input).toHaveValue('');
				});
				await waitFor(() => {
					expect(bananaItem).toHaveAttribute('aria-selected', 'false');
				});
				expect(input).not.toHaveAttribute('aria-activedescendant');
				expect(screen.getByTestId('active-index')).toHaveTextContent('null');
				expect(
					screen.getAllByRole('option').some((item) => item.hasAttribute('data-highlighted')),
				).toBe(false);
			});

			it('clears a closing query and restores the first selected item on reopen', async () => {
				const onItemHighlighted = vi.fn();
				const { user } = await render(MultiplePopupCombobox, {
					props: { onItemHighlighted: onItemHighlighted, ActiveIndexProbe },
				});

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				await user.type(input, 'cherry');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
				});

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				onItemHighlighted.mockClear();
				await user.click(screen.getByTestId('trigger'));

				const reopenedInput = await screen.findByTestId('input');
				const appleItem = await screen.findByRole('option', { name: 'apple' });
				expect(reopenedInput).toHaveValue('');
				await waitFor(() => {
					expect(appleItem).toHaveAttribute('data-highlighted');
				});
				await waitFor(() => {
					expect(reopenedInput).toHaveAttribute('aria-activedescendant', appleItem.id);
				});
				await waitFor(() => {
					expect(screen.getByTestId('active-index')).toHaveTextContent('0');
				});
				await waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalledWith(
						'apple',
						expect.objectContaining({ reason: REASONS.none, index: 0 }),
					);
				});
			});

			it.skipIf(isJSDOM)(
				'scrolls the first selected item into view when clearing (input inside popup)',
				async ({ onTestFinished }) => {
					const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
					onTestFinished(() => scrollIntoView.mockRestore());
					const items = Array.from({ length: 100 }, (_, index) => `item ${index}`);
					const { user } = await render(MultiplePopupCombobox, {
						props: { items: items, defaultValue: ['item 90', 'item 80'], ActiveIndexProbe },
					});

					await user.click(screen.getByTestId('trigger'));
					const input = await screen.findByTestId('input');
					await user.type(input, 'item 0');
					await waitFor(() => {
						expect(screen.queryByRole('option', { name: 'item 80' })).toBe(null);
					});

					scrollIntoView.mockClear();
					await user.clear(input);

					const selectedItem = await screen.findByRole('option', { name: 'item 80' });
					await waitFor(() => {
						expect(selectedItem).toHaveAttribute('data-highlighted');
					});
					await waitFor(() => {
						expect(screen.getByTestId('active-index')).toHaveTextContent('80');
					});
					await waitFor(() => {
						expect(scrollIntoView.mock.contexts).toEqual([selectedItem]);
					});
					expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
				},
			);

			it('restores the highlight when clearing with the input outside the popup', async () => {
				const { user } = await render(
					svelte`
          	<Combobox.Root items={['apple', 'banana', 'cherry']} multiple defaultValue={['apple', 'banana']}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const input = screen.getByTestId('input');
				await user.click(input);
				await user.type(input, 'banana');
				await waitFor(() => expect(screen.queryByRole('option', { name: 'apple' })).toBe(null));

				// Opening already highlights the first selected item in this layout, so clearing
				// the query returns to the same anchor.
				await user.clear(input);
				const apple = await screen.findByRole('option', { name: 'apple' });
				await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));
				expect(input).toHaveAttribute('aria-activedescendant', apple.id);
			});

			it('resets selectedIndex when clearing all selections while open', async () => {
				const items = ['apple', 'banana', 'cherry'];

				const App = svelte`
        	<script lang="ts">
        		let { items, SelectedIndexProbe } = $props();
        		let value = $state.raw(items.slice(0, 2));
        		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
        	</script>
        	<Combobox.Root items={items} multiple value={value} onValueChange={setValue}>
        		<Combobox.Input data-testid="input" />
        		<SelectedIndexProbe />
        		<button type="button" data-testid="clear" onclick={() => setValue([])}>Clear</button>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(App, { props: { items, SelectedIndexProbe } });

				expect(screen.queryByRole('listbox')).toBe(null);

				await user.click(screen.getByTestId('input'));

				expect(await screen.findByRole('listbox')).not.toBe(null);
				expect(screen.getByTestId('selected-index').textContent).toBe('0');

				await user.click(screen.getByTestId('clear'));

				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('null');
				});
			});

			it('re-syncs selectedIndex after an external controlled update when closing', async () => {
				const items = ['apple', 'banana', 'cherry'];

				const App = svelte`
        	<script lang="ts">
        		let { items, SelectedIndexProbe } = $props();
        		let value = $state.raw([items[0]]);
        		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
        	</script>
        	<Combobox.Root items={items} multiple value={value} onValueChange={setValue}>
        		<Combobox.Input data-testid="input" />
        		<SelectedIndexProbe />
        		<button type="button" data-testid="set-external" onclick={() => setValue([items[2]])}>Set external</button>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(App, { props: { items, SelectedIndexProbe } });

				const input = screen.getByTestId('input');
				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);

				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('0');
				});

				await user.click(screen.getByTestId('set-external'));
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('2');
				});
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);

				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('2');
				});
			});

			it('clears selectedIndex when all values are removed externally while closed (no items prop)', async () => {
				const items = ['apple', 'banana', 'cherry'];

				const App = svelte`
        	<script lang="ts">
        		let { items, SelectedIndexProbe } = $props();
        		let value = $state.raw(items.slice(0, 2));
        		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
        	</script>
        	<Combobox.Root multiple value={value} onValueChange={setValue}>
        		<Combobox.Input data-testid="input" />
        		<SelectedIndexProbe />
        		<button type="button" data-testid="external-clear" onclick={() => setValue([])}>Clear</button>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#each items as item (item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/each}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(App, { props: { items, SelectedIndexProbe } });

				const input = screen.getByTestId('input');

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('0');
				});

				await user.keyboard('{Escape}');
				await waitFor(() => {
					expect(screen.queryByRole('listbox')).toBe(null);
				});

				await user.click(screen.getByTestId('external-clear'));
				await waitFor(() => {
					expect(screen.getByTestId('selected-index').textContent).toBe('null');
				});

				await user.click(input);
				expect(await screen.findByRole('listbox')).not.toBe(null);

				expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
					'data-highlighted',
				);
			});

			it('should create multiple hidden inputs for form submission', async () => {
				const items = ['a', 'b', 'c'];
				await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root multiple value={items} name="languages">
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						<Combobox.Item value="a">a</Combobox.Item>
          						<Combobox.Item value="b">b</Combobox.Item>
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				items.forEach((item) => {
					const input = screen.getByDisplayValue(item);
					expect(input).toHaveAttribute('type', 'hidden');
					expect(input.tagName).toBe('INPUT');
				});
			});

			it('does not submit multiple values when disabled', async () => {
				await render(
					svelte`
          	<form data-testid="form">
          		<Combobox.Root multiple disabled name="x" defaultValue={['a']}>
          			<Combobox.Input />
          		</Combobox.Root>
          	</form>
          `,
				);

				const form = screen.getByTestId<HTMLFormElement>('form');

				expect(new FormData(form).getAll('x')).toEqual([]);
			});

			it('should handle disabled state with chips', async () => {
				const { user } = await render(
					svelte`
          	<Combobox.Root multiple disabled defaultValue={['a', 'b']}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Chips>
          			<Combobox.Chip data-testid="chip-a">
          				<Combobox.ChipRemove data-testid="remove-a" />
          			</Combobox.Chip>
          			<Combobox.Chip data-testid="chip-b">
          				<Combobox.ChipRemove data-testid="remove-b" />
          			</Combobox.Chip>
          		</Combobox.Chips>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						<Combobox.Item value="a">a</Combobox.Item>
          						<Combobox.Item value="b">b</Combobox.Item>
          						<Combobox.Item value="c">c</Combobox.Item>
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const chipA = screen.getByTestId('chip-a');
				const removeA = screen.getByTestId('remove-a');

				expect(chipA).toHaveAttribute('aria-disabled', 'true');
				expect(removeA).toHaveAttribute('aria-disabled', 'true');

				await user.click(removeA);
				expect(screen.getByTestId('chip-a')).not.toBe(null);
			});

			it('should handle readOnly state with chips', async () => {
				const { user } = await render(
					svelte`
          	<Combobox.Root multiple readOnly defaultValue={['a', 'b']}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Chips>
          			<Combobox.Chip data-testid="chip-a">
          				<Combobox.ChipRemove data-testid="remove-a" />
          			</Combobox.Chip>
          			<Combobox.Chip data-testid="chip-b">
          				<Combobox.ChipRemove data-testid="remove-b" />
          			</Combobox.Chip>
          		</Combobox.Chips>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						<Combobox.Item value="a">a</Combobox.Item>
          						<Combobox.Item value="b">b</Combobox.Item>
          						<Combobox.Item value="c">c</Combobox.Item>
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const chipA = screen.getByTestId('chip-a');
				const removeA = screen.getByTestId('remove-a');

				expect(chipA).toHaveAttribute('aria-readonly', 'true');

				await user.click(removeA);
				expect(screen.getByTestId('chip-a')).not.toBe(null);
			});
		});
	});

	describe('keyboard interaction', () => {
		it('focuses first item on ArrowDown and last item on ArrowUp', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        						<Combobox.Item value="cherry">cherry</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			await act(async () => input.focus());

			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				const first = screen.getByRole('option', { name: 'apple' });
				expect(input).toHaveAttribute('aria-activedescendant', first.id);
			});

			await user.keyboard('{Escape}');

			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBe(null);
			});

			await user.keyboard('{ArrowUp}');

			await waitFor(() => {
				const last = screen.getByRole('option', { name: 'cherry' });
				expect(input).toHaveAttribute('aria-activedescendant', last.id);
			});
		});

		it('opens, navigates with ArrowDown, and Enter selects', async () => {
			const items = ['apple', 'banana', 'cherry'];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');

			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			// Highlight first item and select it
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			expect(screen.queryByRole('listbox')).toBe(null);
			expect(input).toHaveValue('apple');
		});

		it('Enter selects with manual indices provided to items', async () => {
			const items = ['apple', 'banana', 'cherry'];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string, index: number)}
        							<Combobox.Item value={item} index={index}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');

			await user.click(input);
			await waitFor(() => {
				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			await user.type(input, 'c'); // filter to "cherry"
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			await waitFor(() => {
				expect(input).toHaveValue('cherry');
			});
		});

		it('clicking on "listbox" keeps the focus on the input', async () => {
			const items = ['apple', 'banana', 'cherry'];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByRole('combobox');

			await user.click(input);
			await waitFor(() => {
				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			const listbox = screen.getByRole('listbox');
			await user.click(listbox);
			expect(input).toHaveFocus();

			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			await waitFor(() => {
				expect(input).toHaveValue('apple');
			});
		});

		it('Escape closes the popup without committing when nothing highlighted', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root defaultOpen items={['a', 'b']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			expect(screen.queryByRole('listbox')).not.toBe(null);

			await user.keyboard('{Escape}');
			expect(screen.queryByRole('listbox')).toBe(null);
			expect(input).toHaveValue('');
		});

		it('bubbles Escape key when rendered inline without Positioner/Popup', async () => {
			const onOuterKeyDown = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onOuterKeyDown } = $props(); </script>
        	<div data-testid="outer" onkeydown={(event) => {
            if (event.key === 'Escape') {
              onOuterKeyDown();
            }
          }}>
        		<Combobox.Root inline defaultOpen>
        			<Combobox.Input data-testid="input" />
        			<Combobox.List>
        				<Combobox.Item value="a">a</Combobox.Item>
        				<Combobox.Item value="b">b</Combobox.Item>
        			</Combobox.List>
        		</Combobox.Root>
        	</div>
        `,
				{ props: { onOuterKeyDown } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);

			await waitFor(() => {
				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			await user.keyboard('{Escape}');

			expect(onOuterKeyDown.mock.calls.length).toBe(1);
		});

		it('keeps input value on Enter when inline and no item is highlighted', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root inline items={['Apple', 'Banana']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.List>
        			{#snippet item(item: string)}
        				<Combobox.Item value={item}>
        					{item}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			await user.click(input);
			await user.type(input, 'Ba');

			expect(input).not.toHaveAttribute('aria-activedescendant');
			expect(input).toHaveValue('Ba');

			await user.keyboard('{Enter}');

			expect(input).toHaveValue('Ba');
		});

		it('bubbles Escape key when list is empty and popup hidden with CSS', async () => {
			const onOuterKeyDown = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onOuterKeyDown } = $props(); </script>
        	<div onkeydown={(event) => {
            if (event.key === 'Escape') {
              onOuterKeyDown();
            }
          }}>
        		<Combobox.Root defaultOpen items={[]}>
        			<Combobox.Input />
        			<Combobox.Portal>
        				<Combobox.Positioner data-testid="positioner">
        					<Combobox.Popup>
        						<Combobox.List>
        							{#snippet item(item: string)}
        								<Combobox.Item value={item}>
        									{item}
        								</Combobox.Item>
        							{/snippet}
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</div>
        `,
				{ props: { onOuterKeyDown } },
			);

			const positioner = await screen.findByTestId('positioner');
			positioner.style.display = 'none';

			const input = screen.getByRole('combobox');
			await user.click(input);
			await user.keyboard('{Escape}');

			expect(onOuterKeyDown.mock.calls.length).toBe(1);
		});

		it('does not bubble Escape key when Empty component is present', async () => {
			const onOuterKeyDown = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onOuterKeyDown } = $props(); </script>
        	<div onkeydown={(event) => {
            if (event.key === 'Escape') {
              onOuterKeyDown();
            }
          }}>
        		<Combobox.Root defaultOpen items={[]}>
        			<Combobox.Input />
        			<Combobox.Portal>
        				<Combobox.Positioner data-testid="positioner">
        					<Combobox.Popup>
        						<Combobox.List>
        							{#snippet item(item: string)}
        								<Combobox.Item value={item}>
        									{item}
        								</Combobox.Item>
        							{/snippet}
        						</Combobox.List>
        						<Combobox.Empty>No results.</Combobox.Empty>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</div>
        `,
				{ props: { onOuterKeyDown } },
			);

			const positioner = await screen.findByTestId('positioner');
			positioner.style.display = 'none';

			const input = screen.getByRole('combobox');
			await user.click(input);
			await user.keyboard('{Escape}');

			expect(onOuterKeyDown.mock.calls.length).toBe(0);
		});
	});

	describe('aria attributes', () => {
		it('sets all aria attributes on the input when closed', async () => {
			await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner />
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			expect(input).toHaveAttribute('role', 'combobox');
			expect(input).toHaveAttribute('aria-expanded', 'false');
			expect(input).toHaveAttribute('aria-autocomplete', 'list');
			expect(input).toHaveAttribute('aria-haspopup', 'listbox');
			expect(input).not.toHaveAttribute('aria-controls');
			expect(input).not.toHaveAttribute('aria-activedescendant');
		});

		it('sets all aria attributes on the input when open', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const listbox = screen.getByRole('listbox');

			expect(input).toHaveAttribute('role', 'combobox');
			expect(input).toHaveAttribute('aria-expanded', 'true');
			expect(input).toHaveAttribute('aria-autocomplete', 'list');
			expect(input).toHaveAttribute('aria-haspopup', 'listbox');
			expect(input).toHaveAttribute('aria-controls', listbox.id);
			expect(input).not.toHaveAttribute('aria-activedescendant');
		});

		it('sets aria-expanded on the input when rendered inline and open', async () => {
			await render(
				svelte`
        	<Combobox.Root inline open>
        		<Combobox.Input data-testid="input" />
        		<Combobox.List />
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const listbox = screen.getByRole('listbox');

			expect(input).toHaveAttribute('role', 'combobox');
			expect(input).toHaveAttribute('aria-expanded', 'true');
			expect(input).toHaveAttribute('aria-controls', listbox.id);
		});

		it('sets the popup type on the input when rendered inline as a grid', async () => {
			await render(
				svelte`
        	<Combobox.Root inline open grid>
        		<Combobox.Input data-testid="input" />
        		<Combobox.List />
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const grid = screen.getByRole('grid');

			expect(input).toHaveAttribute('aria-expanded', 'true');
			expect(input).toHaveAttribute('aria-haspopup', 'grid');
			expect(input).toHaveAttribute('aria-controls', grid.id);
		});

		it('keeps the input expanded when rendered inline without the `open` prop', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root inline items={['apple', 'banana']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.List>
        			{#snippet item(item: string)}
        				<Combobox.Item value={item}>
        					{item}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const listbox = screen.getByRole('listbox');

			// The list renders regardless of the internal open state, so the input must not claim
			// to be collapsed before it's interacted with.
			expect(input).toHaveAttribute('aria-expanded', 'true');
			expect(input).toHaveAttribute('aria-controls', listbox.id);

			await user.click(input);

			expect(input).toHaveAttribute('aria-expanded', 'true');
			expect(input).toHaveAttribute('aria-controls', listbox.id);
		});

		it('sets correct attributes on the item when highlighted', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole('combobox');

			await user.click(input);

			expect(input).not.toHaveAttribute('aria-activedescendant');

			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'false');
			});
			expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'false');
			expect(input).toHaveAttribute(
				'aria-activedescendant',
				screen.getByRole('option', { name: 'a' }).id,
			);

			await user.keyboard('{Enter}');
			await user.click(input);

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('aria-selected', 'true');
			});
			expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'false');
		});

		it('sets aria-controls to the dialog popup on trigger', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Trigger>trigger</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const trigger = screen
				.getAllByRole('combobox')
				.find((element) => element.tagName === 'BUTTON')!;
			const popup = screen.getByRole('dialog');

			expect(popup.id).not.toBe('');
			expect(trigger).toHaveAttribute('aria-controls', popup.id);
			expect(trigger).toHaveAttribute('aria-expanded', 'true');

			await user.click(trigger);

			await waitFor(() => {
				expect(trigger).toHaveAttribute('aria-expanded', 'false');
			});
			expect(trigger).not.toHaveAttribute('aria-controls');
		});

		it('points aria-controls at a custom popup id on the trigger', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Trigger>trigger</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup id="custom-popup-id">
        					<Combobox.Input data-testid="input" />
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const trigger = screen
				.getAllByRole('combobox')
				.find((element) => element.tagName === 'BUTTON')!;
			const popup = screen.getByRole('dialog');

			expect(popup.id).toBe('custom-popup-id');
			expect(trigger).toHaveAttribute('aria-controls', 'custom-popup-id');
		});

		it('points aria-controls at a popup id supplied through the render prop', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Trigger>trigger</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					{#snippet render({ children, ...props })}
        						<div {...props} id="custom-render-id">
        							{@render children?.()}
        						</div>
        					{/snippet}
        					<Combobox.Input data-testid="input" />
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const trigger = screen
				.getAllByRole('combobox')
				.find((element) => element.tagName === 'BUTTON')!;
			const popup = screen.getByRole('dialog');

			expect(popup.id).toBe('custom-render-id');
			expect(trigger).toHaveAttribute('aria-controls', 'custom-render-id');
		});
	});

	it('should handle browser autofill', async () => {
		const onInputValueChange = vi.fn();
		const { user } = await render(
			svelte`
      	<script lang="ts"> let { onInputValueChange } = $props(); </script>
      	<Combobox.Root name="test" onInputValueChange={onInputValueChange}>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="a">a</Combobox.Item>
      						<Combobox.Item value="b">b</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { onInputValueChange } },
		);

		const input = screen.getByRole('combobox');

		fireEvent.input(
			screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'test')!,
			{ target: { value: 'b' } },
		);
		await flushMicrotasks();
		expect(onInputValueChange.mock.lastCall?.[0]).toBe('b');
		expect(onInputValueChange.mock.lastCall?.[1].reason).toBe(REASONS.none);

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'true');
		});
	});

	it.each([
		{ lockState: 'readOnly', label: 'inside Field', withField: true, expectedError: 'test' },
		{ lockState: 'disabled', label: 'inside Field', withField: true, expectedError: 'test' },
		{ lockState: 'readOnly', label: 'outside Field', withField: false, expectedError: null },
		{ lockState: 'disabled', label: 'outside Field', withField: false, expectedError: null },
	] as const)(
		'ignores hidden-input autofill when $lockState $label',
		async ({ lockState, withField, expectedError }) => {
			const onValueChange = vi.fn();
			const onInputValueChange = vi.fn();
			const App = svelte`
        	<script lang="ts"> let { withField, lockState, onValueChange, onInputValueChange } = $props(); </script>
        	{#snippet combobox()}
        		<Combobox.Root name={withField ? undefined : 'test'} readOnly={lockState === 'readOnly'} disabled={lockState === 'disabled'} onValueChange={onValueChange} onInputValueChange={onInputValueChange}>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	{/snippet}
        	{#if withField}
        		<Form errors={{ test: 'test' }}>
        			<Field.Root name="test">
        				{@render combobox()}
        				<Field.Error data-testid="error" />
        			</Field.Root>
        		</Form>
        	{:else}
        		{@render combobox()}
        	{/if}
        `;

			await render(App, { props: { withField, lockState, onValueChange, onInputValueChange } });

			const visibleInput = screen.getByTestId<HTMLInputElement>('input');
			const hiddenInput = screen
				.getAllByDisplayValue('')
				.find((el) => el.getAttribute('name') === 'test') as HTMLInputElement;
			expect(hiddenInput).not.toBeUndefined();
			expect(screen.queryByTestId('error')?.textContent ?? null).toBe(expectedError);

			fireEvent.input(hiddenInput, { target: { value: 'b' } });
			await flushMicrotasks();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onInputValueChange).not.toHaveBeenCalled();
			expect(visibleInput.value).toBe('');
			expect(hiddenInput.value).toBe('');
			expect(screen.queryByTestId('error')?.textContent ?? null).toBe(expectedError);
		},
	);

	it('shows all items when opening after browser autofill', async () => {
		const items = ['a', 'b', 'c'];
		const { user } = await render(
			svelte`
      	<script lang="ts"> let { items } = $props(); </script>
      	<Combobox.Root name="test" items={items}>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { items } },
		);

		const input = screen.getByRole('combobox');

		fireEvent.input(
			screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'test')!,
			{ target: { value: 'b' } },
		);
		await flushMicrotasks();

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('listbox')).not.toBe(null);
		});
		expect(screen.getByRole('option', { name: 'a' })).not.toBe(null);
		expect(screen.getByRole('option', { name: 'b' })).not.toBe(null);
		expect(screen.getByRole('option', { name: 'c' })).not.toBe(null);
	});

	it('does not open or filter the popup on browser autofill with insertReplacementText', async () => {
		const items = ['a', 'b', 'c'];
		const { user } = await render(
			svelte`
      	<script lang="ts"> let { items } = $props(); </script>
      	<Combobox.Root name="test" items={items} defaultValue="b">
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { items } },
		);

		const input = screen.getByRole('combobox');

		// Firefox reports autofill on the visible input as `insertReplacementText`. The
		// autofilled text matches the selected label, so it must not count as a typed query
		// that filters the list once the popup opens.
		fireEvent.input(input, { target: { value: 'B' }, inputType: 'insertReplacementText' });
		await flushMicrotasks();

		expect(input).toHaveValue('B');
		expect(screen.queryByRole('listbox')).toBe(null);

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('listbox')).not.toBe(null);
		});
		expect(screen.getByRole('option', { name: 'a' })).not.toBe(null);
		expect(screen.getByRole('option', { name: 'b' })).not.toBe(null);
		expect(screen.getByRole('option', { name: 'c' })).not.toBe(null);
	});

	it('should handle browser autofill with object values', async () => {
		const items = [
			{ country: 'United States', code: 'US' },
			{ country: 'Canada', code: 'CA' },
		];

		await render(
			svelte`
      	<script lang="ts"> let { items } = $props(); </script>
      	<Combobox.Root name="country" items={items} itemToStringLabel={(item: (typeof items)[number]) => item.country} itemToStringValue={(item: (typeof items)[number]) => item.code} defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(item: (typeof items)[1])}
      							<Combobox.Item value={item}>
      								{item.country}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { items } },
		);

		const input = screen.getByRole('combobox');

		fireEvent.input(
			// getByRole('textbox', { hidden: true, name: 'country' }) does not work
			screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'country')!,
			{ target: { value: 'CA' } },
		);
		await flushMicrotasks();

		fireEvent.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	it('should handle browser autofill with object values when autofill uses the label', async () => {
		// Browsers autofill with the displayed text (label), not the underlying value.
		// For example, Chrome will autofill "United States" (the label), not "US" (the value).
		const items = [
			{ country: 'United States', code: 'US' },
			{ country: 'Canada', code: 'CA' },
		];

		const onValueChange = vi.fn();

		await render(
			svelte`
      	<script lang="ts"> let { items, onValueChange } = $props(); </script>
      	<Combobox.Root name="country" items={items} itemToStringLabel={(item: (typeof items)[number]) => item.country} itemToStringValue={(item: (typeof items)[number]) => item.code} onValueChange={onValueChange} defaultOpen>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(item: (typeof items)[1])}
      							<Combobox.Item value={item}>
      								{item.country}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { items, onValueChange } },
		);

		const input = screen.getByRole('combobox');

		// Simulate browser autofill with the LABEL (displayed text), not the value
		fireEvent.input(
			screen.getAllByDisplayValue('').find((el) => el.getAttribute('name') === 'country')!,
			{ target: { value: 'Canada' } }, // Browser sends "Canada" (label), not "CA" (value)
		);
		await flushMicrotasks();

		// onValueChange should be called with the matching object
		expect(onValueChange).toHaveBeenCalledWith(
			{ country: 'Canada', code: 'CA' },
			expect.objectContaining({ reason: REASONS.none }),
		);

		fireEvent.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	it('matches browser autofill against an item rendered label for primitive values regardless of case', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root name="country">
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="US">United States</Combobox.Item>
      						<Combobox.Item value="CA">Canada</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		// The browser autofills the rendered text ("Canada"), not the value ("CA").
		fireEvent.input(hiddenInput, { target: { value: 'canada' } });
		await flushMicrotasks();

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	it('matches browser autofill by serialized value before an earlier rendered label', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root name="country">
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="CA">US</Combobox.Item>
      						<Combobox.Item value="US">United States</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		fireEvent.input(hiddenInput, { target: { value: 'US' } });
		await flushMicrotasks();

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'United States' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
		expect(screen.getByRole('option', { name: 'US' })).toHaveAttribute('aria-selected', 'false');
	});

	it('matches browser autofill when an earlier item has no rendered label', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root name="country">
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="US" />
      						<Combobox.Item value="CA">Canada</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		fireEvent.input(hiddenInput, { target: { value: 'Canada' } });
		await flushMicrotasks();

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	it('matches browser autofill against an item rendered label when using the items prop', async () => {
		const countryNames: Record<string, string> = {
			US: 'United States',
			CA: 'Canada',
		};

		const { user } = await render(
			svelte`
      	<script lang="ts"> let { countryNames } = $props(); </script>
      	<Combobox.Root name="country" items={['US', 'CA']}>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(code: string)}
      							<Combobox.Item value={code}>
      								{countryNames[code]}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
			{ props: { countryNames } },
		);

		const input = screen.getByRole('combobox');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		fireEvent.input(hiddenInput, { target: { value: 'Canada' } });
		await flushMicrotasks();

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'Canada' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	it('does not force-mount the list when autofill matches a serialized value with the items prop', async () => {
		const { user } = await render(
			svelte`
      	<Combobox.Root name="country" items={['US', 'CA']}>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(code: string)}
      							<Combobox.Item value={code}>
      								{code}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		fireEvent.input(hiddenInput, { target: { value: 'CA' } });
		await flushMicrotasks();

		// The serialized value matched directly, so the popup must not be force-mounted.
		expect(document.querySelector('[role="listbox"]')).toBe(null);

		await user.click(input);

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'CA' })).toHaveAttribute('aria-selected', 'true');
		});
	});

	it('marks the field dirty and validates after successful autofill', async () => {
		const validateSpy = vi.fn((value: unknown) => {
			return value === 'CA' ? null : 'error';
		});

		await render(
			svelte`
      	<script lang="ts"> let { validateSpy } = $props(); </script>
      	<Field.Root validationMode="onChange" validate={validateSpy}>
      		<Combobox.Root name="country">
      			<Combobox.Input data-testid="input" />
      			<Combobox.Portal>
      				<Combobox.Positioner>
      					<Combobox.Popup>
      						<Combobox.List>
      							<Combobox.Item value="US">United States</Combobox.Item>
      							<Combobox.Item value="CA">Canada</Combobox.Item>
      						</Combobox.List>
      					</Combobox.Popup>
      				</Combobox.Positioner>
      			</Combobox.Portal>
      		</Combobox.Root>
      	</Field.Root>
      `,
			{ props: { validateSpy } },
		);

		const input = screen.getByTestId('input');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		expect(input).not.toHaveAttribute('data-dirty');

		fireEvent.input(hiddenInput, { target: { value: 'CA' } });
		await flushMicrotasks();

		await waitFor(() => {
			expect(validateSpy).toHaveBeenCalled();
		});

		expect(validateSpy.mock.calls[validateSpy.mock.calls.length - 1][0]).toBe('CA');
		expect(input).toHaveAttribute('data-dirty', '');
	});

	it('does not update field state when autofill is canceled', async () => {
		await render(
			svelte`
      	<Form errors={{ country: 'server error' }}>
      		<Field.Root name="country">
      			<Combobox.Root onValueChange={(_value, eventDetails) => {
              eventDetails.cancel();
            }}>
      				<Combobox.Trigger data-testid="trigger" />
      				<Combobox.Portal>
      					<Combobox.Positioner>
      						<Combobox.Popup>
      							<Combobox.Input />
      							<Combobox.List>
      								<Combobox.Item value="US">United States</Combobox.Item>
      								<Combobox.Item value="CA">Canada</Combobox.Item>
      							</Combobox.List>
      						</Combobox.Popup>
      					</Combobox.Positioner>
      				</Combobox.Portal>
      			</Combobox.Root>
      			<Field.Error data-testid="error" />
      		</Field.Root>
      	</Form>
      `,
		);

		const trigger = screen.getByTestId('trigger');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		expect(trigger).not.toHaveAttribute('data-dirty');
		expect(screen.getByTestId('error')).toHaveTextContent('server error');

		fireEvent.input(hiddenInput, { target: { value: 'CA' } });
		await flushMicrotasks();

		// The change was canceled, so the value never changed and the field keeps its state.
		expect(trigger).not.toHaveAttribute('data-dirty');
		expect(screen.getByTestId('error')).toHaveTextContent('server error');
	});

	it('does not mark the field dirty when input autofill is canceled', async () => {
		await render(
			svelte`
      	<Field.Root>
      		<Combobox.Root name="country" onValueChange={(_value, eventDetails) => {
            eventDetails.cancel();
          }}>
      			<Combobox.Trigger data-testid="trigger" />
      			<Combobox.Portal>
      				<Combobox.Positioner>
      					<Combobox.Popup>
      						<Combobox.Input />
      						<Combobox.List>
      							<Combobox.Item value="US">United States</Combobox.Item>
      							<Combobox.Item value="CA">Canada</Combobox.Item>
      						</Combobox.List>
      					</Combobox.Popup>
      				</Combobox.Positioner>
      			</Combobox.Portal>
      		</Combobox.Root>
      	</Field.Root>
      `,
		);

		const trigger = screen.getByTestId('trigger');
		const hiddenInput = screen
			.getAllByDisplayValue('')
			.find((el) => el.getAttribute('name') === 'country') as HTMLInputElement;

		expect(trigger).not.toHaveAttribute('data-dirty');

		fireEvent.input(hiddenInput, { target: { value: 'CA' } });
		await flushMicrotasks();

		// The change was canceled, so the value never changed and the field stays pristine.
		expect(trigger).not.toHaveAttribute('data-dirty');
	});

	it('should pass autoComplete to the hidden input', async () => {
		await render(
			svelte`
      	<Combobox.Root name="country" autoComplete="country">
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="US">United States</Combobox.Item>
      						<Combobox.Item value="CA">Canada</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		const hiddenInput = screen.getByRole('textbox', { hidden: true });

		expect(input).toHaveAttribute('autocomplete', 'off');
		expect(input).not.toHaveAttribute('name');
		expect(hiddenInput).toHaveAttribute('name', 'country');
		expect(hiddenInput).not.toHaveAttribute('id');
		expect(hiddenInput).toHaveAttribute('autocomplete', 'country');
	});

	describe.skipIf(isJSDOM)('scroll locking', () => {
		describe('touch scroll lock', () => {
			it('applies scroll lock when a touch-opened popup covers the viewport width', async () => {
				await render(
					svelte`
          	<Combobox.Root modal items={['Apple']}>
          		<Combobox.Input />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner data-testid="positioner" style={{ width: 'calc(100vw - 10px)' }}>
          				<Combobox.Popup>
          					<Combobox.List>
          						<Combobox.Item value="Apple">Apple</Combobox.Item>
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const trigger = screen.getByTestId('trigger');

				fireEvent.pointerDown(trigger, { pointerType: 'touch' });
				fireEvent.mouseDown(trigger);

				await screen.findByRole('listbox');

				await waitFor(() => {
					expect(isScrollLocked(trigger.ownerDocument)).toBe(true);
				});
			});

			it('does not apply scroll lock when a touch-opened popup is narrower than the viewport', async () => {
				await render(
					svelte`
          	<Combobox.Root modal items={['Apple']}>
          		<Combobox.Input />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner data-testid="positioner" style={{ width: '240px' }}>
          				<Combobox.Popup>
          					<Combobox.List>
          						<Combobox.Item value="Apple">Apple</Combobox.Item>
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
				);

				const trigger = screen.getByTestId('trigger');

				fireEvent.pointerDown(trigger, { pointerType: 'touch' });
				fireEvent.mouseDown(trigger);

				await screen.findByRole('listbox');

				await act(async () => {
					await new Promise<void>((resolve) => {
						requestAnimationFrame(() => resolve());
					});
				});

				expect(isScrollLocked(trigger.ownerDocument)).toBe(false);
			});
		});
	});

	it('does not open on programmatic input events', async () => {
		await render(
			svelte`
      	<Combobox.Root>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="Darlinghurst">Darlinghurst</Combobox.Item>
      						<Combobox.Item value="Sydney">Sydney</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		fireEvent.input(input, { target: { value: 'Darlinghurst' } });
		await flushMicrotasks();

		expect(screen.queryByRole('listbox')).toBe(null);
	});

	it('opens on paste input events', async () => {
		await render(
			svelte`
      	<Combobox.Root>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						<Combobox.Item value="Darlinghurst">Darlinghurst</Combobox.Item>
      						<Combobox.Item value="Sydney">Sydney</Combobox.Item>
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `,
		);

		const input = screen.getByRole('combobox');
		fireEvent.input(input, {
			target: { value: 'Darlinghurst' },
			inputType: 'insertFromPaste',
		});

		await waitFor(() => {
			expect(screen.getByRole('listbox')).not.toBe(null);
		});
	});

	describe('prop: id', () => {
		it('sets the id on the input when it is outside the popup', async () => {
			await render(
				svelte`
        	<Combobox.Root id="test-id">
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole('combobox');
			await waitFor(() => {
				expect(input).toHaveAttribute('id', 'test-id');
			});
		});

		it('sets the id on the trigger when the input is inside the popup', async () => {
			await render(
				svelte`
        	<Combobox.Root id="test-id" defaultOpen>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const trigger = screen.getByTestId('trigger');
			const input = screen.getByTestId('input');

			expect(trigger).toHaveAttribute('id', 'test-id');
			expect(input).not.toHaveAttribute('id', 'test-id');
		});
	});

	describe('prop: disabled', () => {
		it('should render disabled state on all interactive components', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root disabled>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a" data-testid="item-a">a</Combobox.Item>
        						<Combobox.Item value="b" data-testid="item-b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			expect(input).toHaveAttribute('disabled');
			expect(trigger).toHaveAttribute('disabled');

			// Verify interactions are disabled
			await user.click(trigger);
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('should not open popup when disabled', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root disabled>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			await user.click(input);
			expect(screen.queryByRole('listbox')).toBe(null);

			await user.click(trigger);
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('should prevent keyboard interactions when disabled', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root disabled>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			await user.type(input, 'a');
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('should set disabled attribute on hidden input', async () => {
			await render(
				svelte`
        	<Combobox.Root disabled name="test">
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const hiddenInput = screen.getByRole('textbox', { hidden: true });
			expect(hiddenInput).toHaveAttribute('disabled');
		});
	});

	describe('prop: required', () => {
		it('does not mark the hidden input as required when selection exists in multiple mode', async () => {
			await render(
				svelte`
        	<Combobox.Root multiple required name="languages" value={['a']}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
			);

			const hiddenInput = screen.getByRole('textbox', { hidden: true });
			expect(hiddenInput).not.toBe(null);
			expect(hiddenInput).not.toHaveAttribute('required');
		});

		it('keeps the hidden input required when no selection exists in multiple mode', async () => {
			await render(
				svelte`
        	<Combobox.Root multiple required name="languages" value={[]}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
			);

			const hiddenInput = screen.getByRole('textbox', { hidden: true });
			expect(hiddenInput).not.toBe(null);
			expect(hiddenInput).toHaveAttribute('required');
		});
	});

	describe('prop: readOnly', () => {
		it('should render readOnly state on the input', async () => {
			await render(
				svelte`
        	<Combobox.Root readOnly>
        		<Combobox.Input data-testid="input" />
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			expect(input).toHaveAttribute('aria-readonly', 'true');
			expect(input).toHaveAttribute('readonly');
		});

		it('should expose aria-autocomplete="none" when readOnly', async () => {
			await render(
				svelte`
        	<Combobox.Root readOnly>
        		<Combobox.Input data-testid="input" />
        	</Combobox.Root>
        `,
			);

			expect(screen.getByTestId('input')).toHaveAttribute('aria-autocomplete', 'none');
		});

		it('should open the popup from the input and the trigger when readOnly', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root readOnly>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByTestId('input'));
			expect(await screen.findByRole('listbox')).toHaveAttribute('aria-readonly', 'true');

			await user.keyboard('{Escape}');
			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBe(null);
			});

			await user.click(screen.getByTestId('trigger'));
			expect(await screen.findByRole('listbox')).not.toBe(null);
		});

		it('should browse the items with the arrow keys when readOnly', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root readOnly>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await screen.findByRole('listbox');

			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
			});

			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('data-highlighted');
			});
		});

		it('should not change the input value when typing while readOnly', async () => {
			const onInputValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange } = $props(); </script>
        	<Combobox.Root readOnly onInputValueChange={onInputValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange } },
			);

			const input = screen.getByTestId('input');

			await user.type(input, 'a');

			expect(input).toHaveValue('');
			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it('should set readOnly attribute on hidden input', async () => {
			await render(
				svelte`
        	<Combobox.Root readOnly name="test">
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const hiddenInput = screen.getByRole('textbox', { hidden: true });
			expect(hiddenInput).toHaveAttribute('readonly');
		});

		it('should prevent value changes when readOnly with items', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root readOnly onValueChange={handleValueChange} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a" data-testid="item-a">a</Combobox.Item>
        						<Combobox.Item value="b" data-testid="item-b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const itemA = screen.getByTestId('item-a');
			await user.click(itemA);

			expect(handleValueChange.mock.calls.length).toBe(0);
		});

		it('should not submit the form with Enter on a highlighted item when readOnly', async () => {
			const onSubmit = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onSubmit } = $props(); </script>
        	<form onsubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}>
        		<Combobox.Root readOnly>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<button type="submit">Submit</button>
        	</form>
        `,
				{ props: { onSubmit } },
			);

			await user.click(screen.getByTestId('input'));
			await screen.findByRole('listbox');

			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
			});

			await user.keyboard('{Enter}');

			expect(onSubmit).not.toHaveBeenCalled();
		});

		it('should report arrow-key highlights as keyboard-driven when readOnly', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root readOnly onItemHighlighted={onItemHighlighted}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			// Opening by pointer marks pointer activity, which the arrow key must clear.
			await user.click(screen.getByTestId('input'));
			await screen.findByRole('listbox');
			onItemHighlighted.mockClear();

			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenCalledWith(
					'a',
					expect.objectContaining({ reason: 'keyboard' }),
				);
			});
		});

		it('should not commit a value with Enter on a highlighted item when readOnly', async () => {
			const handleValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleValueChange } = $props(); </script>
        	<Combobox.Root readOnly onValueChange={handleValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { handleValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await screen.findByRole('listbox');

			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-highlighted');
			});

			await user.keyboard('{Enter}');

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(input).toHaveValue('');
		});
	});

	describe('prop: itemToStringLabel', () => {
		const items = [
			{ country: 'United States', code: 'US' },
			{ country: 'Canada', code: 'CA' },
			{ country: 'Australia', code: 'AU' },
		];

		it('uses itemToStringLabel for input value synchronization', async () => {
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} itemToStringLabel={(item: (typeof items)[number]) => item.country} itemToStringValue={(item: (typeof items)[number]) => item.code} defaultOpen>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: { country: string; code: string })}
        							<Combobox.Item value={item}>
        								{item.country}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByRole('combobox');
			await user.click(screen.getByText('Canada'));
			expect(input).toHaveValue('Canada');
		});

		it('shows the label for a controlled object value not in items', async () => {
			const value = { country: 'Japan', code: 'JP' };

			await render(
				svelte`
        	<script lang="ts"> let { items, value } = $props(); </script>
        	<Combobox.Root items={items} value={value} itemToStringLabel={(item) => item.country} itemToStringValue={(item) => item.code}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { items, value } },
			);

			const input = screen.getByRole('combobox');
			expect(input).toHaveValue('Japan');
		});
	});

	describe('prop: itemToStringValue', () => {
		const items = [
			{ country: 'United States', code: 'US' },
			{ country: 'Canada', code: 'CA' },
			{ country: 'Australia', code: 'AU' },
		];

		it('uses itemToStringValue for form submission', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root name="country" items={items} itemToStringLabel={(item) => item.country} itemToStringValue={(item) => item.code} defaultValue={items[0]}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const hiddenInput = screen.getByDisplayValue('US'); // input[name="country"]
			expect(hiddenInput.tagName).toBe('INPUT');
			expect(hiddenInput).toHaveAttribute('name', 'country');
		});

		it('uses itemToStringValue for multiple selection form submission', async () => {
			const values = [items[0], items[1]];
			await render(
				svelte`
        	<script lang="ts"> let { items, values } = $props(); </script>
        	<Combobox.Root name="countries" items={items} itemToStringLabel={(item) => item.country} itemToStringValue={(item) => item.code} multiple defaultValue={values}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, values } },
			);

			values.forEach((value) => {
				const input = screen.getByDisplayValue(value.code);
				expect(input.tagName).toBe('INPUT');
				expect(input).toHaveAttribute('name', 'countries');
			});
		});

		// Svelte: React keys the per-value inputs by the serialized value and only warns on a
		// duplicate. A keyed Svelte each block throws on one, so the inputs are keyed by position.
		it('submits values that serialize to the same string', async () => {
			const values = [
				{ country: 'United States', code: 'US' },
				{ country: 'US Virgin Islands', code: 'US' },
			];
			const { container } = await render(
				svelte`
        	<script lang="ts"> let { values } = $props(); </script>
        	<Combobox.Root name="countries" items={values} itemToStringValue={(item) => item.code} multiple defaultValue={values}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { values } },
			);

			// eslint-disable-next-line testing-library/no-container -- No appropriate method on screen since it's a type=hidden input
			const hiddenInputs = container.querySelectorAll('input[type="hidden"][name="countries"]');
			expect(hiddenInputs).toHaveLength(2);
			expect(hiddenInputs[0]).toHaveValue('US');
			expect(hiddenInputs[1]).toHaveValue('US');
		});
	});

	describe('initial input value derivation', () => {
		it('derives input from defaultValue on first mount when unspecified', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultValue="apple">
        		<Combobox.Input />
        	</Combobox.Root>
        `,
			);

			expect(screen.getByRole('combobox')).toHaveValue('apple');
		});

		it('derives input from defaultValue on first mount with items prop', async () => {
			const items = [{ value: 'apple', label: 'Apple' }];
			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} defaultValue={items[0]}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			expect(screen.getByRole('combobox')).toHaveValue('Apple');
		});

		it('derives input from controlled value on first mount when unspecified', async () => {
			await render(
				svelte`
        	<Combobox.Root value="banana">
        		<Combobox.Input />
        	</Combobox.Root>
        `,
			);

			expect(screen.getByRole('combobox')).toHaveValue('banana');
		});

		it('defaultInputValue overrides derivation when provided', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultValue="apple" defaultInputValue="x">
        		<Combobox.Input />
        	</Combobox.Root>
        `,
			);

			expect(screen.getByRole('combobox')).toHaveValue('x');
		});

		it('inputValue overrides derivation when provided', async () => {
			await render(
				svelte`
        	<Combobox.Root value="apple" inputValue="x">
        		<Combobox.Input />
        	</Combobox.Root>
        `,
			);

			expect(screen.getByRole('combobox')).toHaveValue('x');
		});

		it('multiple mode initial input remains empty', async () => {
			const items = [
				{ value: 'a', label: 'A' },
				{ value: 'b', label: 'B' },
			];
			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root multiple items={items}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getAllByRole('combobox').find((element) => element.tagName === 'INPUT');

			expect(input).toHaveValue('');
		});

		it('does not set input value for input-inside-popup pattern', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultOpen defaultValue="apple">
        		<Combobox.Trigger>Trigger</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getAllByRole('combobox').find((element) => element.tagName === 'INPUT');

			expect(input).toHaveValue('');
		});
	});

	describe('input value synchronization', () => {
		it('updates derived input when controlled value changes externally', async () => {
			const items = [
				{ value: 'apple', label: 'Apple' },
				{ value: 'banana', label: 'Banana' },
			];

			const { setProps } = await render(
				svelte`
        	<script lang="ts"> let { items, value } = $props(); </script>
        	<Combobox.Root items={items} {value}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { items, value: items[0] } },
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			expect(input).toHaveValue('Apple');

			await setProps({ value: items[1] });

			expect(input).toHaveValue('Banana');
		});

		it.each([false, true])(
			'does not force-mount the list when controlled value changes externally (strict: %s)',
			async (strict) => {
				const items = ['apple', 'banana'];
				const labels: Record<string, string> = {
					apple: 'Apple',
					banana: 'Banana',
				};

				const App = svelte`
        	<script lang="ts">
        		let { items, labels } = $props();
        		let withItems = $state.raw<string | null>(null);
        		const setWithItems = (next: any) => { withItems = typeof next === 'function' ? next(withItems) : next; };
        		let withoutItems = $state.raw<string | null>(null);
        		const setWithoutItems = (next: any) => { withoutItems = typeof next === 'function' ? next(withoutItems) : next; };
        	</script>
        	<div>
        		<button type="button" onclick={() => {
                  setWithItems('banana');
                  setWithoutItems('banana');
                }}>Set</button>
        		<Combobox.Root items={items} value={withItems} onValueChange={setWithItems} itemToStringLabel={(item) => labels[item]}>
        			<Combobox.Input data-testid="items-input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							{#snippet item(item: string)}
        								<Combobox.Item value={item}>
        									{labels[item]}
        								</Combobox.Item>
        							{/snippet}
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<Combobox.Root value={withoutItems} onValueChange={setWithoutItems} itemToStringLabel={(item) => labels[item]}>
        			<Combobox.Input data-testid="plain-input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="apple">Apple</Combobox.Item>
        							<Combobox.Item value="banana">Banana</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</div>
        `;

				const { user } = await render(App, { props: { items, labels } }, { strict });

				expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0);

				await user.click(screen.getByRole('button', { name: 'Set' }));

				expect(screen.queryAllByRole('listbox', { hidden: true })).toHaveLength(0);
				expect(screen.getByTestId('items-input')).toHaveValue('Banana');
				expect(screen.getByTestId('plain-input')).toHaveValue('Banana');
			},
		);

		it('re-derives input when items array changes', async () => {
			const initialItems = [
				{ value: 'a', label: 'Apple' },
				{ value: 'b', label: 'Banana' },
			];

			const { setProps } = await render(
				svelte`
        	<script lang="ts"> let { initialItems, items, value } = $props(); </script>
        	<Combobox.Root {items} {value}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { initialItems, items: initialItems, value: initialItems[0] } },
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			expect(input).toHaveValue('Apple');

			const nextItems = [
				{ value: 'a', label: 'Apricot' },
				{ value: 'b', label: 'Banana' },
				{ value: 'c', label: 'Cherry' },
			];

			await setProps({ items: nextItems, value: nextItems[0] });
			expect(input).toHaveValue('Apricot');

			const sameLengthDifferentItems = [
				{ value: 'a', label: 'Ambrosia' },
				{ value: 'b', label: 'Blue Java' },
				{ value: 'c', label: 'Clementine' },
			];

			await setProps({ items: sameLengthDifferentItems, value: sameLengthDifferentItems[0] });
			expect(input).toHaveValue('Ambrosia');
		});

		// DIVERGENCE: `value` is bindable, so clearing the input writes `null` back to the unbound prop
		// and there is no selected label to restore. Base UI keeps the prop at `apple`.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('restores the selected label after a one-step clear and items reload', async () => {
			const itemToStringLabel = (item: string) => (item === 'apple' ? 'Apple' : item);
			const { setProps, user } = await render(
				svelte`
        	<script lang="ts"> let { itemToStringLabel, items } = $props(); </script>
        	<Combobox.Root {items} value="apple" itemToStringLabel={itemToStringLabel}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { itemToStringLabel, items: ['apple'] } },
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			expect(input).toHaveValue('Apple');

			await user.clear(input);
			expect(input).toHaveValue('');

			await setProps({ items: ['apple'] });

			expect(input).toHaveValue('Apple');
		});

		it('reports a single input value change when the controlled value changes', async () => {
			const onInputValueChange = vi.fn();
			const items = [
				{ value: 'a', label: 'Apple' },
				{ value: 'b', label: 'Banana' },
				{ value: 'c', label: 'Cherry' },
			];

			const { setProps } = await render(
				svelte`
        	<script lang="ts"> let { items, onInputValueChange, value } = $props(); </script>
        	<Combobox.Root items={items} {value} onInputValueChange={onInputValueChange}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { items, onInputValueChange, value: items[0] } },
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');

			await setProps({ value: items[1] });

			expect(input).toHaveValue('Banana');
			expect(onInputValueChange).toHaveBeenCalledTimes(1);

			await setProps({ value: items[2] });

			expect(input).toHaveValue('Cherry');
			expect(onInputValueChange).toHaveBeenCalledTimes(2);

			await setProps({ value: items[0] });

			expect(input).toHaveValue('Apple');
			expect(onInputValueChange).toHaveBeenCalledTimes(3);
		});

		it('syncs again after a canceled sync to the same label', async () => {
			let cancelSync = false;

			const App = svelte`
      	<script lang="ts">
      		let { shouldCancelSync, ...props } = $props();
      	</script>
      	<Combobox.Root items={['One', 'Two']} value={props.value} onInputValueChange={(_, eventDetails) => {
              if (shouldCancelSync() && eventDetails.reason === 'none') {
                eventDetails.cancel();
              }
            }}>
      		<Combobox.Input />
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, {
				props: { value: 'One', shouldCancelSync: () => cancelSync },
			});
			const input = screen.getByRole<HTMLInputElement>('combobox');

			expect(input).toHaveValue('One');

			cancelSync = true;
			await setProps({ value: 'Two' });

			expect(input).toHaveValue('One');

			// The input already matches this label, so nothing is written and nothing observes a change.
			cancelSync = false;
			await setProps({ value: 'One' });

			expect(input).toHaveValue('One');

			await setProps({ value: 'Two' });

			expect(input).toHaveValue('Two');
		});

		it('reports a single input value change when the selection is remapped', async () => {
			const onInputValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { onInputValueChange } = $props();
      		let value = $state.raw('Apple');
      		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
      	</script>
      	<Combobox.Root items={['Apple', 'Banana', 'Cherry']} value={value} onValueChange={(next) => setValue(next === 'Banana' ? 'Cherry' : (next ?? ''))} onInputValueChange={onInputValueChange} defaultOpen>
      		<Combobox.Input />
      		<Combobox.List>
      			{#snippet item(item: string)}
      				<Combobox.Item value={item}>
      					{item}
      				</Combobox.Item>
      			{/snippet}
      		</Combobox.List>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { onInputValueChange } });

			await user.click(screen.getByRole('option', { name: 'Banana' }));

			expect(screen.getByRole<HTMLInputElement>('combobox')).toHaveValue('Cherry');
			expect(
				onInputValueChange.mock.calls.map(([next, details]) => [next, details.reason]),
			).toEqual([
				['Banana', 'item-press'],
				['Cherry', 'none'],
			]);
		});

		it('re-syncs the input when the resolved label of an unchanged value changes', async () => {
			const App = svelte`
      	<script lang="ts">
      		let { ...props } = $props();
      	</script>
      	<Combobox.Root items={['a', 'b']} value="b" itemToStringLabel={props.itemToStringLabel}>
      		<Combobox.Input />
      	</Combobox.Root>
      `;

			const { setProps } = await render(App, { props: { itemToStringLabel: (value) => value } });
			const input = screen.getByRole<HTMLInputElement>('combobox');

			expect(input).toHaveValue('b');

			await setProps({
				itemToStringLabel: (value: string) => (value === 'b' ? 'Banana' : value),
			});

			expect(input).toHaveValue('Banana');
		});

		it('restores derived input after items load asynchronously', async () => {
			const { setProps } = await render(
				svelte`
        	<script lang="ts">let { items } = $props();</script>
        	<Combobox.Root {items} value="banana">
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { items: [] } },
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			expect(input).toHaveValue('banana');

			await setProps({ items: ['apple', 'banana', 'bread'] });

			expect(input).toHaveValue('banana');

			await setProps({ items: ['banana'] });

			expect(input).toHaveValue('banana');
		});
	});

	describe.skipIf(isJSDOM)('reopening during the close animation', () => {
		const closeAnimationStyle = `
      @keyframes combobox-close-test {
        to {
          opacity: 0;
        }
      }

      .animation-test-popup[data-ending-style] {
        animation: combobox-close-test 400ms linear;
      }
    `;

		it('shows every item when a controlled reopen interrupts a canceled mirrored-selection clear', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const App = svelte`
      	<script lang="ts">
      		import { REASONS } from '../../../src/base/react/internals/reasons.js';
      		let { closeAnimationStyle } = $props();
      		let open = $state.raw(false);
      		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
      		let inputValue = $state.raw('');
      		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
      	</script>
      	{@html '<style>' + closeAnimationStyle + '</style>'}
      	<button type="button" data-testid="open" onclick={() => setOpen(true)}>Open</button>
      	<Combobox.Root items={['apple', 'apricot', 'banana']} open={open} onOpenChange={setOpen} onValueChange={(value: string | null) => setInputValue(value ?? '')} inputValue={inputValue} onInputValueChange={(value, eventDetails) => {
                if (eventDetails.reason === REASONS.inputClear) {
                  eventDetails.cancel();
                } else {
                  setInputValue(value);
                }
              }}>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup" class="animation-test-popup">
      					<Combobox.Input data-testid="input" />
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { closeAnimationStyle } });

			await user.click(screen.getByTestId('open'));
			const input = await screen.findByTestId('input');
			await user.type(input, 'ap');
			await user.click(await screen.findByRole('option', { name: 'apple' }));

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			await user.click(screen.getByTestId('open'));
			await waitFor(() => expect(popup).not.toHaveAttribute('data-ending-style'));

			expect(input).toHaveValue('apple');
			await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
		});

		it('keeps the typed filter when items change afterwards (input outside popup)', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const App = svelte`
      	<script lang="ts">
      		let { closeAnimationStyle } = $props();
      		let items = $state.raw(['apple', 'apricot', 'banana']);
      		const setItems = (next: any) => { items = typeof next === 'function' ? next(items) : next; };
      	</script>
      	{@html '<style>' + closeAnimationStyle + '</style>'}
      	<button type="button" data-testid="refetch" onclick={() => setItems((prev) => [...prev])}>refetch</button>
      	<Combobox.Root items={items}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup" class="animation-test-popup">
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { closeAnimationStyle } });

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await user.keyboard('{Escape}');

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			await user.click(screen.getByTestId('trigger'));
			await flushMicrotasks();

			expect(input).toHaveValue('app');

			// A new `items` identity must not resync the input to the selected label while the
			// user's filter is still in it.
			await user.click(screen.getByTestId('refetch'));
			await flushMicrotasks();

			expect(input).toHaveValue('app');
		});

		it('keeps filtering when typing reopens the popup (input outside popup)', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { closeAnimationStyle } = $props(); </script>
        	{@html '<style>' + closeAnimationStyle + '</style>'}
        	<Combobox.Root items={['apple', 'apricot', 'banana']} defaultValue="apple">
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup data-testid="popup" class="animation-test-popup">
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { closeAnimationStyle } },
			);

			const input = screen.getByTestId('input');
			expect(input).toHaveValue('apple');

			await user.click(input);
			await user.keyboard('{Backspace}');
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(1));

			await user.keyboard('{Escape}');

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			// Typing reopens the popup, so the keystroke's own "query changed" flag must survive
			// the reopen even when it restores the selected label exactly.
			await user.keyboard('e');
			await flushMicrotasks();

			expect(input).toHaveValue('apple');
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(1));
		});

		it('does not re-emit a clear when closing again without typing (multiple, input outside popup)', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const onInputValueChange = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { closeAnimationStyle, onInputValueChange } = $props(); </script>
        	{@html '<style>' + closeAnimationStyle + '</style>'}
        	<Combobox.Root multiple items={['apple', 'apricot', 'banana']} onInputValueChange={onInputValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup data-testid="popup" class="animation-test-popup">
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { closeAnimationStyle, onInputValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await user.keyboard('{Escape}');

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			// The close path already cleared the input, so nothing survives the reopen.
			await user.click(screen.getByTestId('trigger'));
			await flushMicrotasks();

			expect(input).toHaveValue('');

			onInputValueChange.mockClear();

			await user.keyboard('{Escape}');
			await flushMicrotasks();

			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it('keeps a keystroke typed into an empty input when items refresh synchronously', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const App = svelte`
      	<script lang="ts">
      		let { closeAnimationStyle } = $props();
      		let items = $state.raw(['apple', 'apricot', 'banana']);
      		const setItems = (next: any) => { items = typeof next === 'function' ? next(items) : next; };
      	</script>
      	{@html '<style>' + closeAnimationStyle + '</style>'}
      	<Combobox.Root items={items} defaultValue="apple" onInputValueChange={() => {
                setItems((prev) => [...prev]);
              }}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup" class="animation-test-popup">
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { closeAnimationStyle } });

			const input = screen.getByTestId('input');
			expect(input).toHaveValue('apple');

			await user.click(input);
			await user.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}');
			expect(input).toHaveValue('');

			await user.keyboard('{Escape}');

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			// `ComboboxInput` sets the input value before requesting the open, so the reopen must not
			// judge survival from the stale empty value and let the `items` sync undo the keystroke.
			await user.keyboard('a');
			await flushMicrotasks();

			expect(input).toHaveValue('a');
		});

		it('releases the frozen query when controlled open reopens the popup', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
			const onInputValueChange = vi.fn();

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const App = svelte`
      	<script lang="ts">
      		let { closeAnimationStyle, onInputValueChange } = $props();
      		let open = $state.raw(false);
      		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
      	</script>
      	{@html '<style>' + closeAnimationStyle + '</style>'}
      	<button type="button" data-testid="reopen" onclick={() => setOpen(true)}>Reopen</button>
      	<Combobox.Root multiple items={['apple', 'apricot', 'banana']} open={open} onOpenChange={setOpen} onInputValueChange={onInputValueChange}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup" class="animation-test-popup">
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { closeAnimationStyle, onInputValueChange } });
			const input = screen.getByTestId('input');

			await user.type(input, 'app');
			await user.keyboard('{Escape}');

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			await user.click(screen.getByTestId('reopen'));

			await waitFor(() => expect(input).toHaveValue(''));
			expect(await screen.findByRole('option', { name: 'banana' })).not.toBe(null);

			onInputValueChange.mockClear();
			await user.keyboard('{Escape}');

			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. A function
		// binding whose setter does nothing keeps the parent's value, as Base UI keeps a controlled prop.
		it('unfreezes filtering when a controlled open ignores the close request (multiple, input outside popup)', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple items={['apple', 'apricot', 'banana']} bind:open={() => true, () => {}} onOpenChange={() => {}}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup data-testid="popup">
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'ap');
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(2));

			// The close request clears the input and freezes the query for the exit animation,
			// but the consumer keeps the popup open, so the frozen query must stop filtering.
			await user.keyboard('{Escape}');
			await flushMicrotasks();

			expect(input).toHaveValue('');
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(3));
		});

		it('opens blank when the input only mirrors the selection (single, input inside popup)', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const App = svelte`
      	<script lang="ts">
      		let { closeAnimationStyle } = $props();
      		let value = $state.raw<string | null>(null);
      		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
      		let inputValue = $state.raw('');
      		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
      	</script>
      	{@html '<style>' + closeAnimationStyle + '</style>'}
      	<Combobox.Root items={['apple', 'apricot', 'banana']} value={value} onValueChange={(next: string | null) => {
                setValue(next);
                setInputValue(next ?? '');
              }} inputValue={inputValue} onInputValueChange={setInputValue}>
      		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup" class="animation-test-popup">
      					<Combobox.Input data-testid="input" />
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { closeAnimationStyle } });

			await user.click(screen.getByTestId('trigger'));
			const input = await screen.findByTestId('input');
			await waitFor(() => expect(input).toHaveFocus());

			await user.type(input, 'ap');
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(2));

			await user.click(screen.getByRole('option', { name: 'apple' }));

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			// A consumer mirroring the selection into the popup input must not leave the reopened
			// list filtered by it: an interrupted close opens blank, same as a completed one.
			await user.click(screen.getByTestId('trigger'));

			const inputAfter = await screen.findByTestId('input');
			await waitFor(() => expect(inputAfter).toHaveValue(''));
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(3));
		});

		it('keeps an input value set in the same batch as a controlled reopen (input inside popup)', async ({
			onTestFinished,
		}) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const onInputValueChange = vi.fn();

			const App = svelte`
      	<script lang="ts">
      		let { closeAnimationStyle, onInputValueChange } = $props();
      		let open = $state.raw(false);
      		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
      		let inputValue = $state.raw('');
      		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
      	</script>
      	{@html '<style>' + closeAnimationStyle + '</style>'}
      	<button type="button" data-testid="preset" onclick={() => {
                setInputValue('banana');
                setOpen(true);
              }}>preset</button>
      	<Combobox.Root items={['apple', 'apricot', 'banana']} open={open} onOpenChange={setOpen} inputValue={inputValue} onInputValueChange={(value, eventDetails) => {
                onInputValueChange(value, eventDetails.reason);
                setInputValue(value);
              }}>
      		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup data-testid="popup" class="animation-test-popup">
      					<Combobox.Input data-testid="input" />
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(App, { props: { closeAnimationStyle, onInputValueChange } });

			await user.click(screen.getByTestId('trigger'));
			const input = await screen.findByTestId('input');
			await waitFor(() => expect(input).toHaveFocus());

			await user.type(input, 'ap');
			await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(2));

			await user.keyboard('{Escape}');
			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			onInputValueChange.mockClear();

			// The consumer's value never fed the frozen query, so the reopen cleanup must not
			// mistake it for leftover filter text and clear it.
			await user.click(screen.getByTestId('preset'));
			await flushMicrotasks();

			const inputAfter = await screen.findByTestId('input');
			expect(inputAfter).toHaveValue('banana');
			expect(onInputValueChange).not.toHaveBeenCalledWith('', 'input-clear');
		});

		it('shows every item when selection reopens the popup', async ({ onTestFinished }) => {
			globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

			onTestFinished(() => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
			});

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { closeAnimationStyle } = $props(); </script>
        	{@html '<style>' + closeAnimationStyle + '</style>'}
        	<Combobox.Root items={['apple', 'apricot', 'banana']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup data-testid="popup" class="animation-test-popup">
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { closeAnimationStyle } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'ap');
			await user.click(screen.getByRole('option', { name: 'apple' }));

			const popup = screen.getByTestId('popup');
			await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

			await user.click(screen.getByTestId('trigger'));

			expect(input).toHaveValue('apple');
			await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
		});
	});

	it('does not render aria-orientation on the listbox role', async () => {
		await render(
			svelte`
      	<Combobox.Root defaultOpen>
      		<Combobox.Input />
      		<Combobox.List>
      			<Combobox.Item value="1">1</Combobox.Item>
      		</Combobox.List>
      	</Combobox.Root>
      `,
		);

		// `listbox` is implicitly vertical.
		expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-orientation');
	});

	describe('prop: grid', () => {
		it('sets grid roles when grid is enabled and rows are used', async () => {
			await render(
				svelte`
        	<Combobox.Root grid defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        							<Combobox.Item value="3">3</Combobox.Item>
        						</Combobox.Row>
        						<Combobox.Row>
        							<Combobox.Item value="4">4</Combobox.Item>
        							<Combobox.Item value="5">5</Combobox.Item>
        							<Combobox.Item value="6">6</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const grid = screen.getByRole('grid');
			expect(grid).not.toBe(null);
			const cells = screen.getAllByRole('gridcell');
			expect(cells).toHaveLength(6);
		});

		it('arrow keys navigate across rows and columns in grid mode', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        							<Combobox.Item value="3">3</Combobox.Item>
        						</Combobox.Row>
        						<Combobox.Row>
        							<Combobox.Item value="4">4</Combobox.Item>
        							<Combobox.Item value="5">5</Combobox.Item>
        							<Combobox.Item value="6">6</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('6'));

			await user.keyboard('{ArrowLeft}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

			await user.keyboard('{ArrowUp}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
		});

		it('does not re-report the highlight on keys the grid does not handle', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        						</Combobox.Row>
        						<Combobox.Row>
        							<Combobox.Item value="3">3</Combobox.Item>
        							<Combobox.Item value="4">4</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));
			onItemHighlighted.mockClear();

			// A modifier alone is not navigation; the grid navigator returns the unchanged index.
			await user.keyboard('{Shift}');
			await flushMicrotasks();
			expect(onItemHighlighted).not.toHaveBeenCalled();

			// A horizontal move is handled by the main-orientation path, once.
			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
			expect(onItemHighlighted).toHaveBeenCalledTimes(1);
		});

		// https://github.com/mui/base-ui/issues/4947
		it('moves the input caret on ArrowLeft when no item is highlighted in grid mode', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId<HTMLInputElement>('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.type(input, 'abc');

			expect(input.value).toBe('abc');
			expect(input.selectionStart).toBe(3);

			await user.keyboard('{ArrowLeft}');

			expect(input.selectionStart).toBe(2);
			expect(input.selectionEnd).toBe(2);
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});

		// https://github.com/mui/base-ui/issues/4947
		it('moves the input caret on ArrowRight when no item is highlighted in grid mode', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId<HTMLInputElement>('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.type(input, 'abc');
			input.setSelectionRange(1, 1);

			expect(input.selectionStart).toBe(1);

			await user.keyboard('{ArrowRight}');

			expect(input.selectionStart).toBe(2);
			expect(input.selectionEnd).toBe(2);
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});

		// https://github.com/mui/base-ui/issues/4947
		it('keeps grid navigation when autoHighlight surfaces an item before typing arrow keys', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid autoHighlight onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId<HTMLInputElement>('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.type(input, 'a');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
		});

		it('mirrors horizontal grid navigation in RTL mode', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<DirectionProvider direction="rtl">
        		<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Row>
        								<Combobox.Item value="1">1</Combobox.Item>
        								<Combobox.Item value="2">2</Combobox.Item>
        								<Combobox.Item value="3">3</Combobox.Item>
        							</Combobox.Row>
        							<Combobox.Row>
        								<Combobox.Item value="4">4</Combobox.Item>
        								<Combobox.Item value="5">5</Combobox.Item>
        								<Combobox.Item value="6">6</Combobox.Item>
        							</Combobox.Row>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</DirectionProvider>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

			await user.keyboard('{ArrowLeft}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

			await user.keyboard('{ArrowLeft}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));
		});

		it('supports uneven rows navigation', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        							<Combobox.Item value="3">3</Combobox.Item>
        						</Combobox.Row>
        						<Combobox.Row>
        							<Combobox.Item value="4">4</Combobox.Item>
        							<Combobox.Item value="5">5</Combobox.Item>
        						</Combobox.Row>
        						<Combobox.Row>
        							<Combobox.Item value="6">6</Combobox.Item>
        							<Combobox.Item value="7">7</Combobox.Item>
        							<Combobox.Item value="8">8</Combobox.Item>
        							<Combobox.Item value="9">9</Combobox.Item>
        							<Combobox.Item value="10">10</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

			// Down from last col (3) to shorter row should clamp to last item (5)
			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

			// Up from clamped item (5) should return to same column in previous row (2)
			await user.keyboard('{ArrowUp}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

			// From 2, move down to 5 (same column), then down to 7 in the longer row
			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('7'));

			// Left within last row goes to 6, up to first col in previous row (4)
			await user.keyboard('{ArrowLeft}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('6'));

			await user.keyboard('{ArrowUp}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('4'));
		});

		it('supports uneven rows navigation within groups', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root grid onItemHighlighted={onItemHighlighted} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Group>
        							<Combobox.Row>
        								<Combobox.Item value="1">1</Combobox.Item>
        								<Combobox.Item value="2">2</Combobox.Item>
        								<Combobox.Item value="3">3</Combobox.Item>
        							</Combobox.Row>
        						</Combobox.Group>
        						<Combobox.Group>
        							<Combobox.Row>
        								<Combobox.Item value="4">4</Combobox.Item>
        								<Combobox.Item value="5">5</Combobox.Item>
        							</Combobox.Row>
        						</Combobox.Group>
        						<Combobox.Group>
        							<Combobox.Row>
        								<Combobox.Item value="6">6</Combobox.Item>
        								<Combobox.Item value="7">7</Combobox.Item>
        								<Combobox.Item value="8">8</Combobox.Item>
        								<Combobox.Item value="9">9</Combobox.Item>
        								<Combobox.Item value="10">10</Combobox.Item>
        							</Combobox.Row>
        						</Combobox.Group>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('grid')).not.toBe(null));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('1'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

			await user.keyboard('{ArrowRight}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('3'));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

			await user.keyboard('{ArrowUp}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('2'));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('5'));

			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(onItemHighlighted.mock.lastCall?.[0]).toBe('7'));
		});

		it('does not render aria-orientation on the grid role', async () => {
			await render(
				svelte`
        	<Combobox.Root grid defaultOpen>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="1">1</Combobox.Item>
        							<Combobox.Item value="2">2</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			// The grid role does not support aria-orientation (axe: aria-allowed-attr).
			const grid = screen.getByRole('grid');
			expect(grid).not.toHaveAttribute('aria-orientation');
		});

		it('renders groups with the rowgroup role', async () => {
			await render(
				svelte`
        	<Combobox.Root grid defaultOpen>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Group>
        							<Combobox.GroupLabel>Fruits</Combobox.GroupLabel>
        							<Combobox.Row>
        								<Combobox.Item value="1">1</Combobox.Item>
        								<Combobox.Item value="2">2</Combobox.Item>
        							</Combobox.Row>
        						</Combobox.Group>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			// `grid` may only own `row`/`rowgroup` elements (axe: aria-required-children),
			// and `row` must be owned by `grid`, `rowgroup`, or `treegrid` (axe: aria-required-parent).
			expect(screen.queryByRole('group')).toBeNull();
			expect(screen.getByRole('rowgroup')).toHaveAccessibleName('Fruits');
		});
	});

	describe('prop: multiple', () => {
		it('"single" selects and closes, then reopens with selection focused', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        						<Combobox.Item value="c">c</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.click(screen.getByRole('option', { name: 'b' }));
			expect(screen.queryByRole('listbox')).toBe(null);
			expect(input).toHaveValue('b');

			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			expect(screen.getByRole('option', { name: 'b' })).toHaveAttribute('aria-selected', 'true');
		});

		it('"single" keeps the popup open when selection is canceled', async () => {
			const onValueChange = vi.fn((value, details: Combobox.Root.ChangeEventDetails) => {
				details.cancel();
			});
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root defaultOpen onValueChange={onValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.click(screen.getByRole('option', { name: 'b' }));

			// The change was canceled, so the value never committed and the popup stays open.
			expect(onValueChange).toHaveBeenCalled();
			expect(screen.queryByRole('listbox')).not.toBe(null);
			expect(input).not.toHaveValue('b');
		});

		it('"multiple" clears uncontrolled input after select when filtering', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await flushMicrotasks();
			await user.click(screen.getByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			// After selecting while filtering, uncontrolled input clears
			expect(input).toHaveValue('');
		});

		it('keeps the active item when the post-selection input clear is canceled', async ({
			onTestFinished,
		}) => {
			const items = ['apple', 'apricot', 'banana'];
			const onInputValueChange = vi.fn((_value, details: Combobox.Root.ChangeEventDetails) => {
				if (details.reason === REASONS.inputClear) {
					details.cancel();
				}
			});

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, onInputValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultOpen items={items} onInputValueChange={onInputValueChange}>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, onInputValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			const apple = await screen.findByRole('option', { name: 'apple' });
			fireEvent.mouseMove(apple, { pointerType: 'mouse' });
			await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

			const ariaMutations: MutationRecord[] = [];
			const observer = new MutationObserver((records) => ariaMutations.push(...records));
			observer.observe(input, {
				attributes: true,
				attributeFilter: ['aria-activedescendant'],
			});
			onTestFinished(() => observer.disconnect());

			fireEvent.click(apple);
			await flushMicrotasks();

			expect(onInputValueChange.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
			expect(input).toHaveValue('app');
			expect(apple).toHaveAttribute('data-highlighted');
			expect(input).toHaveAttribute('aria-activedescendant', apple.id);
			expect(ariaMutations).toHaveLength(0);
		});

		it('keeps the filter text when the "item-press" close is canceled (input outside popup)', async () => {
			const { user } = await render(
				svelte`
        	<script lang="ts"> import { REASONS } from '../../../src/base/react/internals/reasons.js'; </script>
        	<Combobox.Root multiple onOpenChange={(open, eventDetails) => {
            if (!open && eventDetails.reason === REASONS.itemPress) {
              eventDetails.cancel();
            }
          }}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await user.click(await screen.findByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			expect(input).toHaveValue('app');
			expect(screen.queryByRole('listbox')).not.toBe(null);
			expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
				'aria-selected',
				'true',
			);

			await user.keyboard('{Escape}');

			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(input).toHaveValue('');
		});

		it('marks the close-path clear as an item press only when an item press closed the popup (input outside popup)', async () => {
			const onInputValueChange = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange } = $props(); </script>
        	<Combobox.Root multiple onInputValueChange={onInputValueChange}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			onInputValueChange.mockClear();

			await user.click(await screen.findByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			expect(input).toHaveValue('');
			expect(onInputValueChange.mock.calls.find((call) => call[0] === '')?.[1].isItemPress).toBe(
				true,
			);

			await user.type(input, 'app');
			onInputValueChange.mockClear();

			// Closing with the keyboard clears the same way, but no item was pressed.
			await user.keyboard('{Escape}');
			await flushMicrotasks();

			expect(input).toHaveValue('');
			expect(onInputValueChange.mock.calls.find((call) => call[0] === '')?.[1].isItemPress).toBe(
				false,
			);
		});

		it('keeps the filter text when the selection clear is canceled (input inside popup)', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple defaultOpen onInputValueChange={(value, eventDetails) => {
            if (eventDetails.isItemPress) {
              eventDetails.cancel();
            }
          }}>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await user.click(await screen.findByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			expect(input).toHaveValue('app');
			expect(screen.queryByRole('listbox')).not.toBe(null);
		});

		it('keeps the filter text in an inline list when the selection clear is canceled', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple inline open onInputValueChange={(value, eventDetails) => {
            if (eventDetails.isItemPress) {
              eventDetails.cancel();
            }
          }}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.List>
        			<Combobox.Item value="apple">apple</Combobox.Item>
        			<Combobox.Item value="apricot">apricot</Combobox.Item>
        			<Combobox.Item value="banana">banana</Combobox.Item>
        		</Combobox.List>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await user.click(await screen.findByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			expect(input).toHaveValue('app');
			expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});

		it('still clears the kept filter text once the popup closes', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple onInputValueChange={(value, eventDetails) => {
            if (eventDetails.isItemPress) {
              eventDetails.cancel();
            }
          }}>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const trigger = screen.getByTestId('trigger');
			await user.click(trigger);

			const input = await screen.findByTestId('input');
			await waitFor(() => expect(input).toHaveFocus());

			await user.type(input, 'app');
			await user.click(await screen.findByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			expect(input).toHaveValue('app');

			// The cleanup clear that runs after the popup closes doesn't carry `isItemPress`, so the
			// recipe doesn't cancel it and the next open starts with a fresh filter.
			await user.keyboard('{Escape}');
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

			await user.click(trigger);

			expect(await screen.findByTestId('input')).toHaveValue('');
		});

		it('clears the input with the "input-clear" reason and the item click event on pointer selection', async () => {
			const onInputValueChange = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultOpen onInputValueChange={onInputValueChange}>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange } },
			);

			await user.type(screen.getByTestId('input'), 'app');
			onInputValueChange.mockClear();

			await user.click(await screen.findByRole('option', { name: 'apple' }));
			await flushMicrotasks();

			expect(onInputValueChange).toHaveBeenCalledWith(
				'',
				expect.objectContaining({ reason: REASONS.inputClear }),
			);
			expect(onInputValueChange.mock.lastCall?.[1].event?.type).toBe('click');
			expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
		});

		it('clears the input with the "input-clear" reason and the originating keydown event on keyboard selection', async () => {
			const onInputValueChange = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultOpen onInputValueChange={onInputValueChange}>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await screen.findByRole('option', { name: 'apple' });

			await user.keyboard('{ArrowDown}');
			await waitFor(() =>
				expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute('data-highlighted'),
			);

			onInputValueChange.mockClear();
			await user.keyboard('{Enter}');
			await flushMicrotasks();

			expect(onInputValueChange).toHaveBeenCalledWith(
				'',
				expect.objectContaining({ reason: REASONS.inputClear }),
			);
			// Keyboard activation synthesizes a click on the highlighted item, but the details carry the
			// originating keydown so consumers see the real user gesture.
			expect(onInputValueChange.mock.lastCall?.[1].event?.type).toBe('keydown');
			expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
		});

		it('keeps the filter text when a drag-select release commits the selection', async () => {
			const onInputValueChange = vi.fn((_value, eventDetails: Combobox.Root.ChangeEventDetails) => {
				if (eventDetails.isItemPress) {
					eventDetails.cancel();
				}
			});

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange } = $props(); </script>
        	<Combobox.Root multiple defaultOpen onInputValueChange={onInputValueChange}>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			const apple = await screen.findByRole('option', { name: 'apple' });
			fireEvent.mouseMove(apple, { pointerType: 'mouse' });
			await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));

			// Press starts outside the item (drag-select), so the commit happens on mouseup.
			fireEvent.mouseUp(apple, { button: 0 });
			await flushMicrotasks();

			expect(input).toHaveValue('app');
			expect(apple).toHaveAttribute('aria-selected', 'true');
			expect(onInputValueChange.mock.lastCall?.[1].isItemPress).toBe(true);
		});

		it.skipIf(isJSDOM)(
			'clears the pending filter with the "input-clear" reason when reopening interrupts the close animation',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const onInputValueChange = vi.fn(
					(_value, eventDetails: Combobox.Root.ChangeEventDetails) => {
						if (eventDetails.isItemPress) {
							eventDetails.cancel();
						}
					},
				);

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style, onInputValueChange } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root multiple items={['apple', 'apricot', 'banana']} onInputValueChange={onInputValueChange}>
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup">
          					<Combobox.Input data-testid="input" />
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style, onInputValueChange } },
				);

				const trigger = screen.getByTestId('trigger');
				await user.click(trigger);

				const input = await screen.findByTestId('input');
				await waitFor(() => expect(input).toHaveFocus());

				await user.type(input, 'app');
				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

				const callsBeforeReopen = onInputValueChange.mock.calls.length;
				await user.click(trigger);

				await waitFor(() => expect(screen.getByTestId('input')).toHaveValue(''));

				const cleanupCall = onInputValueChange.mock.calls
					.slice(callsBeforeReopen)
					.find((call) => call[0] === '');
				expect(cleanupCall).not.toBe(undefined);
				expect(cleanupCall?.[1].reason).toBe(REASONS.inputClear);
				expect(cleanupCall?.[1].isItemPress).toBe(undefined);
				// The synthetic placeholder event proves cleanup clears never carry the reopening gesture.
				expect(cleanupCall?.[1].event.type).toBe('base-ui');
			},
		);

		it.skipIf(isJSDOM)(
			'releases the frozen query when reopening during the close animation with the input outside the popup',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root multiple items={['apple', 'apricot', 'banana']}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup">
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style } },
				);

				const input = screen.getByTestId('input');
				await user.type(input, 'app');
				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

				await user.click(screen.getByTestId('trigger'));

				await waitFor(() => expect(input).toHaveValue(''));
				expect(await screen.findByRole('option', { name: 'banana' })).not.toBe(null);
			},
		);

		it('does not close popup when filtering with input inside popup in multiple mode', async () => {
			const items = ['apple', 'apricot', 'banana'];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root multiple items={items}>
        		<Combobox.Trigger data-testid="trigger">
        			<Combobox.Value />
        		</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const trigger = screen.getByTestId('trigger');
			await user.click(trigger);

			const input = await screen.findByTestId('input');
			await user.type(input, 'app');
			await user.click(screen.getByRole('option', { name: 'apple' }));

			await waitFor(() => {
				expect(screen.queryByRole('listbox')).not.toBe(null);
			});
			expect(input).toHaveValue('');
		});

		it('keeps the popup input focused through keyboard selection and restores the last selection', async () => {
			const items = ['apple', 'apricot', 'banana'];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root multiple items={items}>
        		<Combobox.Trigger data-testid="trigger">
        			<Combobox.Value />
        		</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const trigger = screen.getByTestId('trigger');
			await user.click(trigger);

			const input = await screen.findByTestId('input');
			await user.type(input, 'ban');
			await user.keyboard('{ArrowDown}{Enter}');

			expect(screen.getByRole('dialog')).not.toBe(null);
			expect(input).toHaveFocus();
			expect(input).toHaveValue('');
			expect(trigger).toHaveTextContent('banana');
			expect(screen.getByRole('option', { name: 'banana' })).toHaveAttribute(
				'aria-selected',
				'true',
			);

			await user.keyboard('{Escape}');
			await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
			expect(trigger).toHaveFocus();

			await user.click(trigger);

			const selectedOption = await screen.findByRole('option', { name: 'banana' });
			expect(screen.getByTestId('input')).toHaveValue('');
			expect(selectedOption).toHaveAttribute('aria-selected', 'true');
			await waitFor(() => expect(selectedOption).toHaveAttribute('data-highlighted'));
		});

		it.skipIf(isJSDOM)(
			'keeps filtered popup content stable while closing with input inside popup',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const items = ['apple', 'apricot', 'banana'];
				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style, items } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root multiple items={items}>
          		<Combobox.Trigger data-testid="trigger">
          			<Combobox.Value />
          		</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup" aria-label="Fruits">
          					<Combobox.Input data-testid="input" />
          					<Combobox.Empty>No matches</Combobox.Empty>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style, items } },
				);

				const trigger = screen.getByTestId('trigger');
				await user.click(trigger);

				const input = await screen.findByTestId('input');
				await user.type(input, 'zz');

				await waitFor(() => {
					expect(screen.getByRole('status')).toHaveTextContent('No matches');
				});
				expect(screen.queryByText('apple')).toBe(null);

				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => {
					expect(popup).toHaveAttribute('data-ending-style');
				});

				expect(screen.getByRole('status')).toHaveTextContent('No matches');
				expect(screen.queryByText('apple')).toBe(null);

				// The close animation is long so a slow run can't finish it before the checks above.
				popup.getAnimations().forEach((animation) => animation.finish());
				await waitFor(() => {
					expect(screen.queryByTestId('popup')).toBe(null);
				});

				await user.click(trigger);

				const reopenedInput = await screen.findByTestId('input');
				expect(reopenedInput).toHaveValue('');
				expect(screen.getByText('apple')).not.toBe(null);
			},
		);

		it.skipIf(isJSDOM)(
			'keeps filtered popup content stable when input changes during the close animation',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root multiple items={['apple', 'apricot', 'banana']}>
          		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup">
          					<Combobox.Input data-testid="input" />
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style } },
				);

				await user.click(screen.getByTestId('trigger'));
				const input = await screen.findByTestId('input');
				await user.type(input, 'ap');
				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

				await user.clear(input);

				expect(screen.getByText('apple')).not.toBe(null);
				expect(screen.getByText('apricot')).not.toBe(null);
				expect(screen.queryByText('banana')).toBe(null);
			},
		);

		it.skipIf(isJSDOM)(
			'clears the deferred popup input when reopening during close animation',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const items = ['apple', 'apricot', 'banana'];
				const { user } = await render(
					svelte`
          	<script lang="ts"> let { style, items } = $props(); </script>
          	{@html '<style>' + style + '</style>'}
          	<Combobox.Root multiple items={items}>
          		<Combobox.Trigger data-testid="trigger">
          			<Combobox.Value />
          		</Combobox.Trigger>
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup data-testid="popup" class="animation-test-popup" aria-label="Fruits">
          					<Combobox.Input data-testid="input" />
          					<Combobox.Empty>No matches</Combobox.Empty>
          					<Combobox.List>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { style, items } },
				);

				const trigger = screen.getByTestId('trigger');
				await user.click(trigger);

				const input = await screen.findByTestId('input');
				await user.type(input, 'zz');

				await waitFor(() => {
					expect(screen.getByRole('status')).toHaveTextContent('No matches');
				});

				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => {
					expect(popup).toHaveAttribute('data-ending-style');
				});

				await user.click(trigger);

				await waitFor(() => {
					expect(popup).not.toHaveAttribute('data-ending-style');
				});

				expect(screen.getByTestId('input')).toHaveValue('');
				expect(screen.getByText('apple')).not.toBe(null);
				expect(screen.getByText('banana')).not.toBe(null);
			},
		);

		it.skipIf(isJSDOM)(
			'does not emit another clear when controlled input is already empty on interrupted close',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const onInputValueChange = vi.fn();

				const Test = svelte`
        	<script lang="ts">
        		let { style, onInputValueChange } = $props();
        		let inputValue = $state.raw('');
        		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
        	</script>
        	{@html '<style>' + style + '</style>'}
        	<Combobox.Root multiple items={['apple', 'banana']} inputValue={inputValue} onInputValueChange={(value) => {
                  onInputValueChange(value);
                  setInputValue(value);
                }} onOpenChange={(open) => {
                  if (!open) {
                    setInputValue('');
                  }
                }}>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup data-testid="popup" class="animation-test-popup">
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(Test, { props: { style, onInputValueChange } });
				const trigger = screen.getByTestId('trigger');
				await user.click(trigger);
				await user.type(await screen.findByTestId('input'), 'zz');
				await user.keyboard('{Escape}');

				const popup = screen.getByTestId('popup');
				await waitFor(() => {
					expect(popup).toHaveAttribute('data-ending-style');
				});
				expect(screen.getByTestId('input')).toHaveValue('');

				const callsBeforeReopen = onInputValueChange.mock.calls.length;

				await user.click(trigger);

				await waitFor(() => {
					expect(popup).not.toHaveAttribute('data-ending-style');
				});
				expect(screen.getByTestId('input')).toHaveValue('');
				expect(onInputValueChange).toHaveBeenCalledTimes(callsBeforeReopen);
			},
		);

		it('"multiple" clears typed input on close when no selection made', async () => {
			const onInput = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInput } = $props(); </script>
        	<Combobox.Root multiple defaultOpen onInputValueChange={onInput}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInput } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'app');
			await flushMicrotasks();

			// Close without selecting
			await user.keyboard('{Escape}');

			expect(screen.queryByRole('listbox')).toBe(null);
			expect(input).toHaveValue('');
			expect(onInput.mock.lastCall?.[0]).toBe('');
			expect(onInput.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
		});

		it('does not clear popup input after canceled multiple value changes', async () => {
			const onInputValueChange = vi.fn();
			const onValueChange = vi.fn((value, details: Combobox.Root.ChangeEventDetails) => {
				details.cancel();
			});

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange, onValueChange } = $props(); </script>
        	<Combobox.Root multiple onInputValueChange={onInputValueChange} onValueChange={onValueChange}>
        		<Combobox.Trigger>Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="apricot">apricot</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange, onValueChange } },
			);

			await user.click(screen.getByText('Open'));

			const input = await screen.findByTestId('input');
			// Wait for the popup to finish opening so the input is interactive (the positioner is
			// `inert` until then).
			await screen.findByRole('option', { name: 'apple' });
			await user.type(input, 'app');
			onInputValueChange.mockClear();

			await user.click(screen.getByRole('option', { name: 'apple' }));

			expect(onValueChange).toHaveBeenCalled();
			expect(input).toHaveValue('app');
			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it('"single" clears typed input on close when no selection made (input outside popup)', async () => {
			const onInput = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInput } = $props(); </script>
        	<Combobox.Root defaultOpen onInputValueChange={onInput}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInput } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'zz');
			await flushMicrotasks();

			// Close without selecting
			await user.keyboard('{Escape}');

			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));
			expect(input).toHaveValue('');
			expect(onInput.mock.lastCall?.[0]).toBe('');
			expect(onInput.mock.lastCall?.[1].reason).toBe(REASONS.inputClear);
		});
	});

	describe('prop: filter', () => {
		it('uses custom filter to narrow results', async () => {
			const items = ['alpha', 'beta', 'alphabet', 'alpine'];
			const startsWith = (item: string, q: string) => item.toLowerCase().startsWith(q);

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, startsWith } = $props(); </script>
        	<Combobox.Root items={items} filter={(item, q) => startsWith(String(item), q)}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, startsWith } },
			);

			const input = screen.getByTestId('input');
			await user.type(input, 'alp');
			await flushMicrotasks();

			// Only beta should be filtered out
			expect(screen.queryByText('beta')).toBe(null);
			expect(screen.queryByText('alpha')).not.toBe(null);
			expect(screen.queryByText('alphabet')).not.toBe(null);
			expect(screen.queryByText('alpine')).not.toBe(null);
		});

		it('resets filtered results after selecting when using a custom search stringifier', async () => {
			type Movie = { id: number; english: string; romaji: string };
			const movies: Movie[] = [
				{ id: 1, english: 'Spirited Away', romaji: 'Sen to Chihiro no Kamikakushi' },
				{ id: 2, english: 'My Neighbor Totoro', romaji: 'Tonari no Totoro' },
				{ id: 3, english: 'Princess Mononoke', romaji: 'Mononoke Hime' },
			];

			const stringifyMovie = (movie: Movie | null) =>
				movie ? `${movie.english} ${movie.romaji}` : '';

			const MultilingualFilterCombobox = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { stringifyMovie, movies } = $props();
      		let value = $state.raw<any | null>(null);
      		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
      		const { contains } = Combobox.useFilter({ value });
      		const filter = (item: any | null, query: string) => {
      		if (!item) {
      		return false;
      		}
      		return contains(item, query, stringifyMovie);
      		};
      	</script>
      	<Combobox.Root items={movies} value={value} onValueChange={setValue} filter={filter} itemToStringLabel={(movie) => movie?.english ?? ''}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(movie: any)}
      							<Combobox.Item value={movie}>
      								{movie.english}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(MultilingualFilterCombobox, {
				props: { stringifyMovie, movies },
			});
			const input = screen.getByRole('combobox');

			await user.click(input);
			await screen.findByRole('listbox');

			await user.type(input, 'tonari');

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'Spirited Away' })).toBe(null);
			});

			await user.click(screen.getByRole('option', { name: 'My Neighbor Totoro' }));

			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBe(null);
			});

			await user.click(input);
			await screen.findByRole('listbox');

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'Spirited Away' })).not.toBe(null);
			});
		});
	});

	describe('prop: filteredItems', () => {
		it('resets external filteredItems when reopening after a selection', async () => {
			interface TestItem {
				id: number;
				label: string;
				label2: string;
			}

			const testItems: TestItem[] = [
				{
					id: 1,
					label: 'apple',
					label2: 'one',
				},
				{
					id: 2,
					label: 'orange',
					label2: 'two',
				},
				{
					id: 3,
					label: 'banana',
					label2: 'three',
				},
			];

			function getItemLabelToFilter(item: TestItem | null) {
				return item ? `${item.label} ${item.label2}` : '';
			}

			function getItemLabelToDisplay(item: TestItem | null) {
				return item ? item.label || item.label2 : '';
			}

			const FilteredItemsCombobox = svelte`
      	<script lang="ts">
      		import { Combobox } from '../../../src/index.js';
      		let { testItems, getItemLabelToFilter, getItemLabelToDisplay } = $props();
      		let searchValue = $state.raw('');
      		const setSearchValue = (next: any) => { searchValue = typeof next === 'function' ? next(searchValue) : next; };
      		let value = $state.raw<any | null>(null);
      		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
      		const deferredSearchValue = $derived(searchValue);
      		const { contains } = Combobox.useFilter({ value });
      		const resolvedSearchValue = $derived(searchValue === '' || deferredSearchValue === '' ? searchValue : deferredSearchValue);
      		const filteredItems = $derived.by(() => {
      		return testItems.filter((item) =>
      		contains(item, resolvedSearchValue, getItemLabelToFilter),
      		);
      		});
      	</script>
      	<Combobox.Root items={testItems} filteredItems={filteredItems} inputValue={searchValue} onInputValueChange={setSearchValue} value={value} onValueChange={setValue} itemToStringLabel={getItemLabelToDisplay} isItemEqualToValue={(item, v) => item?.id === v?.id}>
      		<Combobox.Input />
      		<Combobox.Portal>
      			<Combobox.Positioner sideOffset={4}>
      				<Combobox.Popup>
      					<Combobox.Empty>No items found.</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item: any)}
      							<Combobox.Item value={item}>
      								<Combobox.ItemIndicator />
      								{item.label}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(FilteredItemsCombobox, {
				props: { testItems, getItemLabelToFilter, getItemLabelToDisplay },
			});
			const input = screen.getByRole('combobox');

			await user.click(input);
			await user.type(input, 'one');

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'orange' })).toBe(null);
			});

			await user.click(screen.getByRole('option', { name: 'apple' }));

			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBe(null);
			});

			await user.click(input);

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'orange' })).not.toBe(null);
			});
		});

		it('uses filteredItems when items prop is omitted', async () => {
			const fruits = ['Apple', 'Banana', 'Cherry'];

			const FilteredItemsOnlyCombobox = svelte`
      	<script lang="ts">
      		let { fruits } = $props();
      		let value = $state.raw<string | null>(null);
      		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
      	</script>
      	<Combobox.Root filteredItems={fruits} value={value} onValueChange={setValue}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner sideOffset={4}>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(FilteredItemsOnlyCombobox, { props: { fruits } });
			const input = screen.getByTestId('input');

			await user.click(input);
			await screen.findByRole('listbox');
			await user.click(screen.getByRole('option', { name: 'Apple' }));

			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBe(null);
			});

			await user.click(input);
			await screen.findByRole('listbox');

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'Banana' })).not.toBe(null);
			});
		});

		it('highlights the externally filtered item order when filtering reorders items', async () => {
			const fruits = ['Apple', 'Banana', 'Zucchini'];
			const onItemHighlighted = vi.fn();

			const ReorderingFilteredItemsCombobox = svelte`
      	<script lang="ts">
      		let { fruits, onItemHighlighted } = $props();
      		let input = $state.raw('');
      		const setInput = (next: any) => { input = typeof next === 'function' ? next(input) : next; };
      		const filteredItems = $derived.by(() => {
      		if (input.length > 0) {
      		return [...fruits].reverse();
      		}
      		return fruits;
      		});
      	</script>
      	<Combobox.Root autoHighlight filteredItems={filteredItems} inputValue={input} onInputValueChange={setInput} onItemHighlighted={onItemHighlighted}>
      		<Combobox.Input data-testid="input" />
      		<Combobox.Portal>
      			<Combobox.Positioner sideOffset={4}>
      				<Combobox.Popup>
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user } = await render(ReorderingFilteredItemsCombobox, {
				props: { fruits, onItemHighlighted },
			});
			const input = screen.getByTestId('input');

			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			onItemHighlighted.mockClear();

			await user.type(input, 'a');

			await waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});

			const [highlightedValue] = onItemHighlighted.mock.lastCall ?? [];
			expect(highlightedValue).toBe('Zucchini');
		});

		it('opens a reordered external list at the selected value in rendered-list coordinates', async () => {
			const fruits = ['Apple', 'Banana', 'Cherry'];
			const onItemHighlighted = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { fruits, onItemHighlighted } = $props(); </script>
        	<Combobox.Root items={fruits} filteredItems={['Cherry', 'Apple']} multiple defaultValue={['Apple']} onItemHighlighted={onItemHighlighted}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { fruits, onItemHighlighted } },
			);

			await user.click(screen.getByRole('combobox'));

			const apple = await screen.findByRole('option', { name: 'Apple' });
			const cherry = screen.getByRole('option', { name: 'Cherry' });
			await waitFor(() => expect(apple).toHaveAttribute('data-highlighted'));
			expect(cherry).not.toHaveAttribute('data-highlighted');
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe('Apple');
		});

		it('resets an initially empty external result when opening a grouped selection', async () => {
			const groups = [
				{ value: 'Fruits', items: ['Apple', 'Banana'] },
				{ value: 'Vegetables', items: ['Carrot'] },
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { groups } = $props(); </script>
        	<Combobox.Root items={groups} filteredItems={[]} defaultValue="Banana">
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(group: (typeof groups)[number])}
        							<Combobox.Group items={group.items}>
        								<Combobox.GroupLabel>
        									{group.value}
        								</Combobox.GroupLabel>
        								<Combobox.Collection>
        									{#snippet children(item: string)}
        										<Combobox.Item value={item}>
        											{item}
        										</Combobox.Item>
        									{/snippet}
        								</Combobox.Collection>
        							</Combobox.Group>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { groups } },
			);

			expect(screen.getByTestId('input')).toHaveValue('Banana');

			await user.click(screen.getByTestId('input'));

			expect(await screen.findAllByRole('option')).toHaveLength(3);
			expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute(
				'aria-selected',
				'true',
			);
		});
	});

	describe('prop: openOnInputClick', () => {
		it('keeps the popup open on a second input click by default', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			// Click input again should not toggle closed automatically
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
		});

		it('does not open on input click when false, but opens on typing', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root openOnInputClick={false}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			expect(screen.queryByRole('listbox')).toBe(null);

			await user.type(input, 'a');
			expect(screen.queryByRole('listbox')).not.toBe(null);
		});
	});

	describe('scroll reset on input value change', () => {
		const manyItems = Array.from({ length: 50 }, (_, index) => `item-${index}`);

		it.skipIf(isJSDOM)(
			'resets the list scroll position to the top when the query changes',
			async () => {
				const filteringItems = Array.from({ length: 50 }, (_, index) =>
					index < 25 ? `alpha-${index}` : `beta-${index - 25}`,
				);

				const { user } = await render(
					svelte`
          	<script lang="ts"> let { filteringItems } = $props(); </script>
          	<Combobox.Root items={filteringItems}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List style={{ maxHeight: 100, overflowY: 'auto' }}>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { filteringItems } },
				);

				const input = screen.getByTestId('input');
				await user.click(input);

				const list = screen.getByRole('listbox');
				list.scrollTop = 40;
				expect(list.scrollTop).toBeGreaterThan(0);

				// Remove the current first item while keeping enough matches for the list to scroll.
				await user.type(input, 'b');

				await waitFor(() => {
					expect(list.scrollTop).toBe(0);
				});
			},
		);

		it.skipIf(isJSDOM)(
			'resets manually filtered children without deferring the reset until hover',
			async () => {
				const filteringItems = Array.from({ length: 50 }, (_, index) =>
					index < 25 ? `alpha-${index}` : `beta-${index - 25}`,
				);

				const ManuallyFilteredCombobox = svelte`
        	<script lang="ts">
        		let { filteringItems } = $props();
        		let inputValue = $state.raw('');
        		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
        		const visibleItems = $derived(filteringItems.filter((item) => item.startsWith(inputValue)));
        	</script>
        	<Combobox.Root inputValue={inputValue} onInputValueChange={setInputValue}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List style={{ maxHeight: 100, overflowY: 'auto' }}>
        						{#each visibleItems as item (item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/each}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(ManuallyFilteredCombobox, { props: { filteringItems } });
				const input = screen.getByTestId('input');
				await user.click(input);

				const list = screen.getByRole('listbox');
				list.scrollTop = 40;
				expect(list.scrollTop).toBeGreaterThan(0);

				await user.type(input, 'b');

				await waitFor(() => {
					expect(list.scrollTop).toBe(0);
				});

				// A later highlight must not consume a typed-input reset that should already be cleared.
				list.scrollTop = 40;
				const visibleOption = screen.getByRole('option', { name: 'beta-5' });
				fireEvent.mouseMove(visibleOption, { pointerType: 'mouse' });
				await waitFor(() => {
					expect(visibleOption).toHaveAttribute('data-highlighted');
				});
				expect(list.scrollTop).toBe(40);
			},
		);

		it.skipIf(isJSDOM)(
			'resets the scroll position of a scrollable wrapper around the list',
			async () => {
				const { user } = await render(
					svelte`
          	<script lang="ts"> let { manyItems } = $props(); </script>
          	<Combobox.Root items={manyItems}>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<div data-testid="viewport" style="max-height: 100px; overflow-y: auto">
          						<Combobox.List style={{ overflowY: 'auto' }}>
          							{#snippet item(item: string)}
          								<Combobox.Item value={item}>
          									{item}
          								</Combobox.Item>
          							{/snippet}
          						</Combobox.List>
          					</div>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { manyItems } },
				);

				const input = screen.getByTestId('input');
				await user.click(input);

				const viewport = screen.getByTestId('viewport');
				viewport.scrollTop = 40;
				expect(viewport.scrollTop).toBeGreaterThan(0);

				await user.type(input, 'item-1');

				await waitFor(() => {
					expect(viewport.scrollTop).toBe(0);
				});
			},
		);

		it.skipIf(isJSDOM)('skips clipping ancestors when finding the scroll container', async () => {
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { manyItems } = $props(); </script>
        	<Combobox.Root items={manyItems}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<div data-testid="viewport" style="height: 100px; overflow-y: auto">
        						<div style="overflow-y: clip">
        							<Combobox.List>
        								{#snippet item(item: string)}
        									<Combobox.Item value={item}>
        										{item}
        									</Combobox.Item>
        								{/snippet}
        							</Combobox.List>
        						</div>
        					</div>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { manyItems } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);

			const viewport = screen.getByTestId('viewport');
			viewport.scrollTop = 40;
			expect(viewport.scrollTop).toBeGreaterThan(0);

			await user.type(input, 'item-1');

			await waitFor(() => {
				expect(viewport.scrollTop).toBe(0);
			});
		});

		it.skipIf(isJSDOM)(
			'keeps the auto-highlighted first item in view after the query changes',
			async () => {
				const { user } = await render(
					svelte`
          	<script lang="ts"> let { manyItems } = $props(); </script>
          	<Combobox.Root items={manyItems} autoHighlight>
          		<Combobox.Input data-testid="input" />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List style={{ maxHeight: 100, overflowY: 'auto' }}>
          						{#snippet item(item: string)}
          							<Combobox.Item value={item}>
          								{item}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { manyItems } },
				);

				const input = screen.getByTestId('input');
				await user.click(input);

				const list = screen.getByRole('listbox');
				list.scrollTop = 40;

				await user.type(input, 'item-1');

				await waitFor(() => {
					expect(list.scrollTop).toBe(0);
				});
			},
		);

		it.skipIf(isJSDOM)(
			'resets the scroll container when filtering reorders retained items',
			async () => {
				const items = Array.from({ length: 10 }, (_, index) => `item-${index}`);

				const ReorderingCombobox = svelte`
        	<script lang="ts">
        		let { items } = $props();
        		let inputValue = $state.raw('');
        		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
        		const filteredItems = $derived(inputValue === '' ? items : [...items].reverse());
        	</script>
        	<Combobox.Root filteredItems={filteredItems} inputValue={inputValue} onInputValueChange={setInputValue}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List style={{ maxHeight: 60, overflowY: 'auto' }}>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item} style={{ height: 24 }}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(ReorderingCombobox, { props: { items } });
				const input = screen.getByTestId('input');
				await user.click(input);

				const list = screen.getByRole('listbox');
				list.scrollTop = 40;
				expect(list.scrollTop).toBeGreaterThan(0);

				await user.type(input, 'x');

				await waitFor(() => {
					expect(screen.getAllByRole('option')[0]).toHaveTextContent('item-9');
				});
				await waitFor(() => {
					expect(list.scrollTop).toBe(0);
				});
			},
		);

		it.skipIf(isJSDOM)(
			'resets only the nearest scrollable wrapper when composed in a scrollable dialog',
			async () => {
				const { user } = await render(
					svelte`
          	<script lang="ts"> let { manyItems } = $props(); </script>
          	<Combobox.Root items={manyItems} inline open>
          		<div role="dialog" data-testid="dialog" style="height: 80px; overflow-y: auto; overflow-anchor: none">
          			<div style="height: 100px">
          			</div>
          			<Combobox.Input data-testid="input" />
          			<div data-testid="viewport" style="height: 100px; overflow-y: auto">
          				<Combobox.List>
          					{#snippet item(item: string)}
          						<Combobox.Item value={item}>
          							{item}
          						</Combobox.Item>
          					{/snippet}
          				</Combobox.List>
          			</div>
          		</div>
          	</Combobox.Root>
          `,
					{ props: { manyItems } },
				);

				const input = screen.getByTestId('input');
				const dialog = screen.getByTestId('dialog');
				const viewport = screen.getByTestId('viewport');
				await user.click(input);
				dialog.scrollTop = 150;
				viewport.scrollTop = 40;
				const dialogScrollTop = dialog.scrollTop;
				expect(dialog.scrollTop).toBeGreaterThan(0);
				expect(viewport.scrollTop).toBeGreaterThan(0);

				await user.keyboard('item-1');

				await waitFor(() => {
					expect(viewport.scrollTop).toBe(0);
				});
				expect(dialog.scrollTop).toBe(dialogScrollTop);
			},
		);

		it.skipIf(isJSDOM)('does not reset a surrounding dialog', async () => {
			const dialogRef = { current: null as HTMLDivElement | null };
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { manyItems, dialogRef } = $props(); </script>
        	<Combobox.Root items={manyItems} open>
        		<div {@attach (node) => { dialogRef.current = node; return () => { dialogRef.current = null; }; }} role="dialog" data-testid="dialog" style="height: 80px; overflow-y: auto; overflow-anchor: none">
        			<div style="height: 100px">
        			</div>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal container={dialogRef}>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							{#snippet item(item: string)}
        								<Combobox.Item value={item}>
        									{item}
        								</Combobox.Item>
        							{/snippet}
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</div>
        	</Combobox.Root>
        `,
				{ props: { manyItems, dialogRef } },
			);

			const input = screen.getByTestId('input');
			const dialog = screen.getByTestId('dialog');
			await user.click(input);
			dialog.scrollTop = dialog.scrollHeight;
			const dialogScrollTop = dialog.scrollTop;
			expect(dialogScrollTop).toBeGreaterThan(0);

			await user.keyboard('item-1');

			expect(dialog.scrollTop).toBe(dialogScrollTop);
		});
	});

	describe('prop: autoHighlight', () => {
		describe('asynchronous items', () => {
			const AsyncCombobox = svelte`
      	<script lang="ts">
      		let { items = [], dataProp = 'items', popupRef, ...props } = $props();
      		let popupElement = $state.raw(null);
      		$effect.pre(() => {
      			if (popupRef) popupRef.current = popupElement;
      		});
      	</script>
      	<Combobox.Root {...(dataProp === 'items' ? { items } : { filteredItems: items })} autoHighlight filter={null} {...props}>
      		<Combobox.Input />
      		<Combobox.Trigger data-testid="trigger" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup bind:ref={popupElement}>
      					<Combobox.Empty>No matches</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			it.each(['items', 'filteredItems'] as const)(
				'highlights a candidate arriving after typing with %s',
				async (dataProp) => {
					const onItemHighlighted = vi.fn();
					const onValueChange = vi.fn();
					const { user, setProps } = await render(AsyncCombobox, {
						props: {
							dataProp: dataProp,
							onItemHighlighted: onItemHighlighted,
							onValueChange: onValueChange,
						},
					});
					const input = screen.getByRole('combobox');
					await user.type(input, '32');
					onItemHighlighted.mockClear();
					await setProps({ items: ['32', '320'] });

					const option = screen.getByRole('option', { name: '32' });
					expect(option).toHaveAttribute('data-highlighted');
					expect(input).toHaveAttribute('aria-activedescendant', option.id);
					expect(onItemHighlighted).toHaveBeenCalledExactlyOnceWith(
						'32',
						expect.objectContaining({ index: 0, reason: 'none' }),
					);

					await user.keyboard('{Enter}');
					expect(onValueChange).toHaveBeenCalledExactlyOnceWith('32', expect.anything());
				},
			);

			it('waits for a controlled popup to open', async () => {
				const { user, setProps } = await render(AsyncCombobox, {
					props: { items: ['32'], open: false },
				});
				await user.type(screen.getByRole('combobox'), '32');
				await setProps({ open: true });
				expect(screen.getByRole('option')).toHaveAttribute('data-highlighted');
			});

			// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change: the
			// input press that `user.type` starts with would open it. An accessor whose setter does
			// nothing binds it, so the parent's value holds, as Base UI keeps a controlled prop.
			// AsyncCombobox's rest props drop a setter, so this repeats its markup with the binding.
			const HeldOpenCombobox = svelte`
      	<script lang="ts">
      		let { items = [], open, ...props } = $props();
      	</script>
      	<Combobox.Root {items} autoHighlight filter={null} {...props} bind:open={() => open, () => {}}>
      		<Combobox.Input />
      		<Combobox.Trigger data-testid="trigger" />
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Empty>No matches</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item: string)}
      							<Combobox.Item value={item}>
      								{item}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			it('discards the request when a rejected typed open is followed by a controlled open', async () => {
				const { user, setProps } = await render(HeldOpenCombobox, {
					props: {
						items: ['32'],
						open: false,
						onOpenChange: (nextOpen, details) => {
							if (nextOpen && details.reason === 'input-change') {
								details.cancel();
							}
						},
					},
				});
				await user.type(screen.getByRole('combobox'), '32');
				await setProps({ open: true });
				expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
			});

			it('keeps a hovered item highlighted when individually rendered items arrive', async () => {
				const ChildrenCombobox = svelte`
        	<script lang="ts">
        		let { results } = $props();
        	</script>
        	<Combobox.Root autoHighlight>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#each results as item (item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/each}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user, setProps } = await render(ChildrenCombobox, { props: { results: [] } });
				await user.type(screen.getByRole('combobox'), 'a');
				await setProps({ results: ['a1', 'a2', 'a3'] });

				const option = screen.getByRole('option', { name: 'a3' });
				await user.hover(option);
				expect(option).toHaveAttribute('data-highlighted');
			});

			it('highlights the first result when typing filters out individually rendered items', async () => {
				const FilteredCombobox = svelte`
        	<script lang="ts">
        		let query = $state.raw('');
        		const setQuery = (next: any) => { query = typeof next === 'function' ? next(query) : next; };
        		const fruits = $derived(['apple', 'banana', 'blackberry', 'blueberry'].filter((fruit) =>
        		fruit.includes(query),
        		));
        	</script>
        	<Combobox.Root autoHighlight onInputValueChange={setQuery}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#each fruits as fruit (fruit)}
        							<Combobox.Item value={fruit}>
        								{fruit}
        							</Combobox.Item>
        						{/each}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(FilteredCombobox);
				const input = screen.getByRole('combobox');
				await user.type(input, 'b');
				await user.keyboard('{ArrowDown}');
				expect(screen.getByRole('option', { name: 'blackberry' })).toHaveAttribute(
					'data-highlighted',
				);

				await user.type(input, 'l');
				const option = screen.getByRole('option', { name: 'blackberry' });
				expect(option).toHaveAttribute('data-highlighted');
				expect(input).toHaveAttribute('aria-activedescendant', option.id);
			});

			// DIVERGENCE: `open` is bindable; the parent's value holds through `HeldOpenCombobox` above.
			it('discards the request when an ignored typed open is followed by another open', async () => {
				const onOpenChange = vi.fn();
				const { user, setProps } = await render(HeldOpenCombobox, {
					props: { items: ['32'], open: false, onOpenChange: onOpenChange },
				});
				await user.type(screen.getByRole('combobox'), '32');
				await user.click(screen.getByTestId('trigger'));
				// A trigger press opens on the frame after `mousedown`, which `user.click` can beat.
				await waitFor(() => {
					expect(onOpenChange).toHaveBeenLastCalledWith(
						true,
						expect.objectContaining({ reason: REASONS.triggerPress }),
					);
				});
				await setProps({ open: true });
				expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
			});

			it.each(['Trigger', 'ArrowDown'] as const)(
				'discards the request when a rejected typed open is followed by opening with %s',
				async (method) => {
					const { user } = await render(AsyncCombobox, {
						props: {
							items: ['32', '320'],
							onOpenChange: (nextOpen, details) => {
								if (nextOpen && details.reason === 'input-change') {
									details.cancel();
								}
							},
						},
					});
					const input = screen.getByRole('combobox');
					await act(() => input.focus());
					await user.keyboard('32');
					expect(screen.queryByRole('listbox')).toBe(null);

					if (method === 'Trigger') {
						await user.click(screen.getByTestId('trigger'));
					} else {
						await user.keyboard('{ArrowDown}');
					}

					// A trigger press opens on the frame after `mousedown`, which `user.click` can beat.
					const option = await screen.findByRole('option', { name: '32' });
					expect(option).not.toHaveAttribute('data-highlighted');
					expect(input).not.toHaveAttribute('aria-activedescendant');
				},
			);

			it('discards the request when the controlled input is cleared', async () => {
				const onValueChange = vi.fn();
				const ControlledCombobox = svelte`
        	<script lang="ts">
        		let { onValueChange, AsyncCombobox, clear = false, items = [] } = $props();
        		let inputValue = $state.raw('');
        		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
        	</script>
        	<AsyncCombobox items={items} inputValue={clear ? '' : inputValue} onInputValueChange={setInputValue} onValueChange={onValueChange} />
        `;
				const { user, setProps } = await render(ControlledCombobox, {
					props: { onValueChange, AsyncCombobox },
				});
				const input = screen.getByRole('combobox');
				await user.type(input, '32');
				await setProps({ clear: true });
				await setProps({ clear: true, items: ['32'] });
				expect(input).toHaveValue('');
				expect(input).not.toHaveAttribute('aria-activedescendant');
				expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
				await user.keyboard('{Enter}');
				expect(onValueChange).not.toHaveBeenCalled();
			});

			it.skipIf(isJSDOM)(
				'discards the request when a controlled close is interrupted',
				async () => {
					const popupRef = { current: null as HTMLDivElement | null };
					const { user, setProps } = await render(AsyncCombobox, {
						props: { open: true, popupRef: popupRef },
					});
					const input = screen.getByRole('combobox');
					await user.type(input, '32');
					const animation = popupRef.current!.animate({ opacity: [1, 0] }, { duration: 10000 });

					globalThis.BASE_UI_ANIMATIONS_DISABLED = false;
					try {
						await setProps({ open: false, items: ['32'] });
						await setProps({ open: true, items: ['32'] });
						expect(input).toHaveValue('32');
						expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
					} finally {
						globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
						animation.cancel();
					}
				},
			);

			it('does not reset keyboard navigation when candidates change', async () => {
				const { user, setProps } = await render(AsyncCombobox);
				await user.type(screen.getByRole('combobox'), '32');
				await setProps({ items: ['32', '320'] });
				await user.keyboard('{ArrowDown}');
				expect(screen.getByRole('option', { name: '320' })).toHaveAttribute('data-highlighted');
				await setProps({ items: ['321', '320'] });
				expect(screen.getByRole('option', { name: '320' })).toHaveAttribute('data-highlighted');
			});

			it('discards the request when autoHighlight is disabled', async () => {
				const { user, setProps } = await render(AsyncCombobox);
				await user.type(screen.getByRole('combobox'), '32');
				await setProps({ autoHighlight: false });
				await setProps({ autoHighlight: true, items: ['32'] });
				expect(screen.getByRole('option')).not.toHaveAttribute('data-highlighted');
			});
		});

		it('does not auto-highlight on initial open when no selection', async () => {
			await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} autoHighlight defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			expect(screen.getByRole('listbox')).not.toBe(null);
			expect(input).not.toHaveAttribute('aria-activedescendant');
		});

		it('shows the selected item as selected on initial open (no active highlight)', async () => {
			await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} defaultValue="banana" autoHighlight defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			const banana = screen.getByRole('option', { name: 'banana' });

			expect(banana).toHaveAttribute('aria-selected', 'true');
			// Highlight is applied only after filtering begins
			expect(input).not.toHaveAttribute('aria-activedescendant');
		});

		it('highlights the first matching item after typing (single mode)', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} autoHighlight>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await user.type(input, 'ch');

			const cherry = await screen.findByRole('option', { name: 'cherry' });
			expect(input).toHaveAttribute('aria-activedescendant', cherry.id);
		});

		it('highlights the first matching item after IME composition', async () => {
			await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} autoHighlight openOnInputClick={false}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			fireEvent.compositionStart(input);
			fireEvent.input(input, { target: { value: 'ch' } });
			fireEvent.compositionEnd(input, { data: 'ch' });

			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			const cherry = await screen.findByRole('option', { name: 'cherry' });
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', cherry.id));
		});

		it('highlights the first matching item for a static list without the items prop', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root autoHighlight>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="alpha">alpha</Combobox.Item>
        						<Combobox.Item value="alphabet">alphabet</Combobox.Item>
        						<Combobox.Item value="beta">beta</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole('combobox');
			await user.type(input, 'al');

			const alpha = screen.getByRole('option', { name: 'alpha' });
			await waitFor(() => expect(alpha).toHaveAttribute('data-highlighted'));
			expect(input).toHaveAttribute('aria-activedescendant', alpha.id);

			await user.type(input, ' ');
			expect(alpha).toHaveAttribute('data-highlighted');
			expect(input).toHaveAttribute('aria-activedescendant', alpha.id);
		});

		it('keeps gridcell typeahead active across Space in row mode without selecting', async () => {
			const onValueChange = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root autoHighlight grid onValueChange={onValueChange}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Row>
        							<Combobox.Item value="new-york">new york</Combobox.Item>
        							<Combobox.Item value="new-jersey">new jersey</Combobox.Item>
        						</Combobox.Row>
        						<Combobox.Row>
        							<Combobox.Item value="old-town">old town</Combobox.Item>
        							<Combobox.Item value="other">other</Combobox.Item>
        						</Combobox.Row>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);

			const input = screen.getByRole('combobox');
			await user.type(input, 'new');

			const newYork = screen.getByRole('gridcell', { name: 'new york' });
			await waitFor(() => expect(newYork).toHaveAttribute('data-highlighted'));
			expect(input).toHaveAttribute('aria-activedescendant', newYork.id);

			await user.type(input, ' ');
			expect(newYork).toHaveAttribute('data-highlighted');
			expect(input).toHaveAttribute('aria-activedescendant', newYork.id);
			expect(input).toHaveValue('new ');
			expect(onValueChange.mock.calls.length > 0).toBe(false);
		});

		it('does not run follow-up state changes after canceled input value changes', async () => {
			const onValueChange = vi.fn();
			const onOpenChange = vi.fn();
			const onInputValueChange = vi.fn((value, details: Combobox.Root.ChangeEventDetails) => {
				details.cancel();
			});

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onInputValueChange, onOpenChange, onValueChange } = $props(); </script>
        	<Combobox.Root defaultValue="apple" openOnInputClick={false} onInputValueChange={onInputValueChange} onOpenChange={onOpenChange} onValueChange={onValueChange}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onInputValueChange, onOpenChange, onValueChange } },
			);

			const input = screen.getByRole('combobox');

			await user.clear(input);

			expect(onInputValueChange).toHaveBeenCalled();
			expect(onValueChange).not.toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(screen.queryByRole('listbox')).toBe(null);

			onInputValueChange.mockClear();
			onOpenChange.mockClear();

			await user.type(input, 'b');

			expect(onInputValueChange).toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('retains highlight when query is cleared back to empty', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} autoHighlight>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');

			await user.type(input, 'a');
			await waitFor(() => {
				expect(screen.queryByRole('listbox')).not.toBe(null);
			});
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

			await user.clear(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
		});

		it('retains highlight when clearing the query with input-change behavior', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} autoHighlight>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			await user.type(input, 'ban');
			await screen.findByRole('option', { name: 'banana' });
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
			const highlightedBefore = input.getAttribute('aria-activedescendant');
			expect(highlightedBefore).not.toBe(null);

			await user.clear(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
		});

		it('highlights the first matching item after typing (multiple mode)', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} multiple autoHighlight>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');

			await user.type(input, 'ba');
			await waitFor(() => {
				expect(screen.queryByRole('listbox')).not.toBe(null);
			});

			const activeId = input.getAttribute('aria-activedescendant');
			expect(activeId).not.toBe(null);
			const activeEl = document.getElementById(activeId!);
			expect(activeEl?.textContent).toBe('banana');
		});

		it('clears highlight after removing the highlighted chip while filtering (multiple mode)', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} multiple autoHighlight defaultOpen defaultValue={['apple']}>
        		<Combobox.Chips>
        			<Combobox.Value>
        				{#snippet children(value: string[])}
        					{#each value as item (item)}
        						<Combobox.Chip>
        							{item}
        							<Combobox.ChipRemove aria-label="Remove {item}" />
        						</Combobox.Chip>
        					{/each}
        					<Combobox.Input data-testid="input" />
        				{/snippet}
        			</Combobox.Value>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			await waitFor(() => {
				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			await user.type(input, 'a');
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

			await user.click(screen.getByRole('button', { name: 'Remove apple', hidden: true }));

			await waitFor(() => expect(input.getAttribute('aria-activedescendant')).toBe(null));
		});

		it('keeps the active item highlighted after clearing the last selected value', async () => {
			const items = [
				{ id: 'js', value: 'JavaScript' },
				{ id: 'ts', value: 'TypeScript' },
				{ id: 'py', value: 'Python' },
				{ id: 'rb', value: 'Ruby' },
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} multiple>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: (typeof items)[number])}
        							<Combobox.Item value={item}>
        								{item.value}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');

			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			await user.click(screen.getByRole('option', { name: 'JavaScript' }));
			await user.click(screen.getByRole('option', { name: 'TypeScript' }));

			await user.type(input, 'pyth');
			await user.click(screen.getByRole('option', { name: 'Python' }));

			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

			input.focus();
			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			await user.hover(screen.getByRole('option', { name: 'JavaScript' }));
			await user.click(screen.getByRole('option', { name: 'JavaScript' }));
			await user.hover(screen.getByRole('option', { name: 'TypeScript' }));
			await user.click(screen.getByRole('option', { name: 'TypeScript' }));

			const pythonOption = screen.getByRole('option', { name: 'Python' });
			await user.hover(pythonOption);
			await user.click(pythonOption);

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', pythonOption.id);
			});

			await user.keyboard('{ArrowDown}');
			const rubyOption = screen.getByRole('option', { name: 'Ruby' });
			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', rubyOption.id);
			});
		});

		it('does not shift highlight to the previous selected item on Enter deselect', async () => {
			const items = [
				{ id: 'js', value: 'JavaScript' },
				{ id: 'ts', value: 'TypeScript' },
				{ id: 'py', value: 'Python' },
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} multiple defaultValue={[items[0], items[1]]}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: (typeof items)[number])}
        							<Combobox.Item value={item}>
        								{item.value}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');

			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const typeScriptOption = screen.getByRole('option', { name: 'TypeScript' });
			await user.hover(typeScriptOption);
			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
			});

			expect(typeScriptOption).toHaveAttribute('aria-selected', 'true');

			await user.keyboard('{Enter}');

			await waitFor(() => {
				expect(typeScriptOption).toHaveAttribute('aria-selected', 'false');
			});
			expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
		});

		it('continues ArrowDown navigation from the Enter-selected item (multiple mode)', async () => {
			const items = [
				{ id: 'js', value: 'JavaScript' },
				{ id: 'ts', value: 'TypeScript' },
				{ id: 'py', value: 'Python' },
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} multiple>
        		<Combobox.Chips>
        			<Combobox.Value>
        				{#snippet children(value: (typeof items)[number][])}
        					{#each value as item (item.id)}
        						<Combobox.Chip aria-label={item.value}>
        							{item.value}
        							<Combobox.ChipRemove aria-label="Remove {item.value}" />
        						</Combobox.Chip>
        					{/each}
        					<Combobox.Input data-testid="input" />
        				{/snippet}
        			</Combobox.Value>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: (typeof items)[number])}
        							<Combobox.Item value={item}>
        								{item.value}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const typeScriptOption = screen.getByRole('option', { name: 'TypeScript' });
			await user.hover(typeScriptOption);
			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
			});

			await user.keyboard('{Enter}');
			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', typeScriptOption.id);
			});

			await user.keyboard('{ArrowDown}');

			const pythonOption = screen.getByRole('option', { name: 'Python' });
			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', pythonOption.id);
			});
		});

		it('clears active highlight when removing the highlighted chip item', async () => {
			const items = [
				{ id: 'js', value: 'JavaScript' },
				{ id: 'ts', value: 'TypeScript' },
				{ id: 'py', value: 'Python' },
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} multiple defaultValue={[items[0], items[1]]}>
        		<Combobox.Chips>
        			<Combobox.Value>
        				{#snippet children(value: (typeof items)[number][])}
        					{#each value as item (item.id)}
        						<Combobox.Chip aria-label={item.value}>
        							{item.value}
        							<Combobox.ChipRemove aria-label="Remove {item.value}" />
        						</Combobox.Chip>
        					{/each}
        					<Combobox.Input data-testid="input" />
        				{/snippet}
        			</Combobox.Value>
        		</Combobox.Chips>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: (typeof items)[number])}
        							<Combobox.Item value={item}>
        								{item.value}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant');
			});

			const highlightedOption = document.getElementById(
				input.getAttribute('aria-activedescendant')!,
			);
			const highlightedLabel = highlightedOption?.textContent;
			expect(highlightedLabel).not.toBe(null);

			await user.click(
				screen.getByRole('button', { name: `Remove ${highlightedLabel as string}`, hidden: true }),
			);

			await waitFor(() => {
				expect(input.getAttribute('aria-activedescendant')).toBe(null);
			});
		});

		it('keeps highlight in sync after selecting then backspacing to a single match', async () => {
			const items = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} autoHighlight>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			// Select index 4
			await user.click(screen.getByRole('option', { name: 'epsilon' }));
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

			// Reopen and press Backspace to narrow to a single match
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			// Backspace once: from 'epsilon' -> 'epsilo', which should still only match 'epsilon'
			await user.keyboard('{Backspace}');
			const epsilon = await screen.findByRole('option', { name: 'epsilon' });
			// With autoHighlight, the first (and only) item should be highlighted
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', epsilon.id));
		});

		it('navigates on first ArrowDown after editing selection to a new matching query', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['Apple', 'Grape', 'Grapefruit']} autoHighlight>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('input');

			// Open and select Apple
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			await user.click(screen.getByRole('option', { name: 'Apple' }));

			// Edit input to "Ape" (matches Grape and Grapefruit)
			await user.click(input);
			await user.clear(input);
			await user.type(input, 'Ape');
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const grape = screen.getByRole('option', { name: 'Grape' });
			const grapefruit = screen.getByRole('option', { name: 'Grapefruit' });

			// With autoHighlight, first match is highlighted immediately
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', grape.id));

			// One ArrowDown should move to the next match (no double keypress needed)
			await user.keyboard('{ArrowDown}');
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', grapefruit.id));
		});

		it('updates highlighted callback with newly filtered first item', async () => {
			const onItemHighlighted = vi.fn();
			const items = ['banana', 'apple', 'apricot'];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, onItemHighlighted } = $props(); </script>
        	<Combobox.Root items={items} autoHighlight defaultOpen onItemHighlighted={onItemHighlighted}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, onItemHighlighted } },
			);

			const input = screen.getByRole('combobox');

			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			await user.click(input);
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});
			const [initialValue] = onItemHighlighted.mock.lastCall ?? [];
			expect(initialValue).toBe('banana');

			onItemHighlighted.mockClear();

			await user.type(input, 'ap');

			await waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});
			const [nextValue, data] = onItemHighlighted.mock.lastCall ?? [];
			expect(nextValue).toBe('apple');
			expect(data.reason).toBe('none');
			expect(data.index).toBe(0);
		});

		it('fires a single clearing highlight on Enter selection', async () => {
			const onItemHighlighted = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onItemHighlighted } = $props(); </script>
        	<Combobox.Root items={['Apple', 'Apricot', 'Banana']} autoHighlight onItemHighlighted={onItemHighlighted}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onItemHighlighted } },
			);

			const input = screen.getByRole('combobox');

			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			await user.type(input, 'app');

			// Reset history to focus on close events only.
			onItemHighlighted.mockClear();
			await user.keyboard('{Enter}');
			await flushMicrotasks();

			const clearingCalls = onItemHighlighted.mock.calls.filter((call) => call[0] === undefined);
			expect(clearingCalls.length).toBe(1);
			const postClearCalls = onItemHighlighted.mock.calls.slice(
				onItemHighlighted.mock.calls.indexOf(clearingCalls[0]) + 1,
			);
			expect(postClearCalls.every((c) => c[0] === undefined)).toBe(true);
		});
	});

	describe('prop: onItemHighlighted', () => {
		it('fires on keyboard navigation', async () => {
			const items = ['a', 'b', 'c'];
			const onItemHighlighted = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, onItemHighlighted } = $props(); </script>
        	<Combobox.Root items={items} onItemHighlighted={onItemHighlighted}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, onItemHighlighted } },
			);

			const input = screen.getByTestId('input');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(onItemHighlighted.mock.calls.length).toBeGreaterThan(0);
			});
			const [value, eventDetails] = onItemHighlighted.mock.lastCall ?? [];
			expect(value).toBe('a');
			expect(eventDetails.reason).toBe('keyboard');
			expect(eventDetails.index).toBe(0);
			expect(eventDetails.event).toBeInstanceOf(KeyboardEvent);
			expect(eventDetails.event.key).toBe('ArrowDown');
		});

		// DIVERGENCE: React derives `onPointerLeave` from native `pointerout`, so the dispatched
		// `pointerout` reaches the item's leave handler there. Svelte listens to the native
		// `pointerleave`, which a dispatched `pointerout` does not fire.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('passes native mouse and pointer events for pointer highlights', async () => {
			const items = ['a', 'b', 'c'];
			const onItemHighlighted = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, onItemHighlighted } = $props(); </script>
        	<Combobox.Root items={items} onItemHighlighted={onItemHighlighted}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, onItemHighlighted } },
			);

			await user.click(screen.getByTestId('input'));
			const option = await screen.findByRole('option', { name: 'b' });
			const hoverEvent = new MouseEvent('mousemove', { bubbles: true });
			fireEvent(option, hoverEvent);

			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith('b', expect.anything());
			});
			const eventDetails = onItemHighlighted.mock.lastCall?.[1];
			expect(eventDetails.reason).toBe('pointer');
			expect(eventDetails.event).toBeInstanceOf(MouseEvent);
			expect(eventDetails.event).toBe(hoverEvent);
			expect(eventDetails.event).not.toBeInstanceOf(PointerEvent);

			const leaveEvent = new PointerEvent('pointerout', {
				bubbles: true,
				pointerType: 'mouse',
			});
			fireEvent(option, leaveEvent);
			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(
					undefined,
					expect.objectContaining({ reason: 'pointer', event: leaveEvent }),
				);
			});
			expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(leaveEvent);
		});

		const HighlightCombobox = svelte`
    	<script lang="ts">
    		let { ...props } = $props();
    	</script>
    	<Combobox.Root items={['apple', 'apricot', 'banana']} onItemHighlighted={props.onItemHighlighted}>
    		<Combobox.Input data-testid="input" />
    		<Combobox.Clear data-testid="clear" keepMounted />
    		<Combobox.Portal>
    			<Combobox.Positioner>
    				<Combobox.Popup>
    					<Combobox.List>
    						{#snippet item(item: string)}
    							<Combobox.Item value={item}>
    								{item}
    							</Combobox.Item>
    						{/snippet}
    					</Combobox.List>
    				</Combobox.Popup>
    			</Combobox.Positioner>
    		</Combobox.Portal>
    	</Combobox.Root>
    `;

		async function highlightFirstWithKeyboard(
			user: Awaited<ReturnType<typeof render>>['user'],
			onItemHighlighted: ReturnType<typeof vi.fn>,
		) {
			await user.click(screen.getByTestId('input'));
			await user.keyboard('{ArrowDown}');
			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith('apple', expect.anything());
			});
		}

		it('reports a pointer highlight after keyboard navigation', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(HighlightCombobox, {
				props: { onItemHighlighted: onItemHighlighted },
			});
			await highlightFirstWithKeyboard(user, onItemHighlighted);

			fireEvent.mouseMove(screen.getByRole('option', { name: 'banana' }));
			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith('banana', expect.anything());
			});
			expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe('pointer');
		});

		it('reports no keyboard reason when typing clears the highlight', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(HighlightCombobox, {
				props: { onItemHighlighted: onItemHighlighted },
			});
			await highlightFirstWithKeyboard(user, onItemHighlighted);

			await user.keyboard('a');
			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, expect.anything());
			});
			expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe('none');
		});

		it('reports no keyboard reason when the clear button clears the highlight', async () => {
			const onItemHighlighted = vi.fn();
			const { user } = await render(HighlightCombobox, {
				props: { onItemHighlighted: onItemHighlighted },
			});
			await highlightFirstWithKeyboard(user, onItemHighlighted);

			fireEvent.click(screen.getByTestId('clear'));
			await waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(undefined, expect.anything());
			});
			const details = onItemHighlighted.mock.lastCall?.[1];
			expect(details.reason).toBe('none');
			expect(details.event.type).toBe('click');
		});
	});

	describe('highlight restoration when clearing the query', () => {
		it('returns the highlight to the selected item when the input is cleared', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} defaultValue="cherry">
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup aria-label="Select item">
        					<Combobox.Input aria-label="Search" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByTestId('trigger'));
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search' });

			await user.type(input, 'ap');
			await screen.findByRole('option', { name: 'apple' });

			await user.clear(input);
			await screen.findByRole('option', { name: 'cherry' });

			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
			const activeId = input.getAttribute('aria-activedescendant');
			expect(document.getElementById(activeId!)?.textContent).toBe('cherry');
		});

		it('returns the highlight to the selected item without the items prop', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root defaultValue="cherry">
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup aria-label="Select item">
        					<Combobox.Input aria-label="Search" />
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        						<Combobox.Item value="cherry">cherry</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByTestId('trigger'));
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search' });

			await user.type(input, 'ap');
			await screen.findByRole('option', { name: 'apple' });

			await user.clear(input);
			await screen.findByRole('option', { name: 'cherry' });

			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
			const activeId = input.getAttribute('aria-activedescendant');
			expect(document.getElementById(activeId!)?.textContent).toBe('cherry');
		});

		it('restores an array-valued single selection when the query is cleared', async () => {
			const items = [
				[1, 2],
				[3, 4],
				[5, 6],
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} defaultValue={items[1]} itemToStringLabel={(item: number[]) => item.join('-')}>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup aria-label="Select item">
        					<Combobox.Input aria-label="Search" />
        					<Combobox.List>
        						{#snippet item(item: number[])}
        							<Combobox.Item value={item}>
        								{item.join('-')}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			await user.click(screen.getByTestId('trigger'));
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));
			const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Search' });

			// The array is a single-select value, not a list of selected values.
			const selected = screen.getByRole('option', { name: '3-4' });
			await waitFor(() => expect(selected).toHaveAttribute('data-highlighted'));

			await user.type(input, '1');
			await screen.findByRole('option', { name: '1-2' });

			await user.clear(input);
			const restored = await screen.findByRole('option', { name: '3-4' });
			await waitFor(() => expect(restored).toHaveAttribute('data-highlighted'));
			await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', restored.id));
		});

		it('does not highlight anything when there is no selected item', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await user.click(input);
			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			await user.type(input, 'ap');
			await screen.findByRole('option', { name: 'apple' });

			await user.clear(input);
			await screen.findByRole('option', { name: 'cherry' });

			expect(input).not.toHaveAttribute('aria-activedescendant');
		});
	});

	describe('prop: open', () => {
		// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. A function
		// binding whose setter does nothing keeps the parent's value, as Base UI keeps a controlled prop.
		it('controls the open state', async () => {
			const { setProps, user } = await render(
				svelte`
        	<script lang="ts">let { open } = $props();</script>
        	<Combobox.Root bind:open={() => open, () => {}}>
        		<Combobox.Input />
        		<Combobox.Trigger>Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { open: false } },
			);

			const input = screen.getByRole('combobox');

			await user.click(input);
			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBe(null);
			});

			await setProps({ open: true });
			await waitFor(() => {
				expect(screen.getByRole('listbox')).not.toBe(null);
			});

			await user.click(document.body);
			await waitFor(() => {
				expect(screen.getByRole('listbox')).not.toBe(null);
			});
		});

		it('keeps filtering responsive after selection when inline and open is controlled', async () => {
			const items = ['Apple', 'Apricot', 'Banana', 'Grape', 'Orange'];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} open inline>
        		<Combobox.Input data-testid="input" />
        		<Combobox.List>
        			{#snippet item(item: string)}
        				<Combobox.Item value={item}>
        					{item}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');

			await user.type(input, 'ap');

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
			});

			await user.click(screen.getByRole('option', { name: 'Apple' }));

			await user.clear(input);
			await user.type(input, 'ba');

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'Banana' })).not.toBe(null);
			});
		});

		// DIVERGENCE: `open` is bindable, so an unbound prop takes the root's own change. A function
		// binding whose setter does nothing keeps the parent's value, as Base UI keeps a controlled prop.
		it('releases filtering when a controlled popup ignores a close request', async () => {
			const items = ['Apple', 'Apricot', 'Banana', 'Grape', 'Orange'];
			const onOpenChange = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, onOpenChange } = $props(); </script>
        	<Combobox.Root items={items} bind:open={() => true, () => {}} onOpenChange={onOpenChange}>
        		<Combobox.Trigger>Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input data-testid="input" />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, onOpenChange } },
			);

			const input = screen.getByTestId('input');

			await user.type(input, 'ap');

			await waitFor(() => {
				expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
			});

			await user.click(screen.getByRole('option', { name: 'Apple' }));

			expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(screen.getByRole('dialog')).not.toBe(null);

			await user.clear(input);
			await user.type(input, 'ba');

			expect(input).toHaveValue('ba');
			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'Banana' })).not.toBe(null);
			});
			expect(screen.queryByRole('option', { name: 'Apple' })).toBe(null);
		});

		it.skipIf(isJSDOM)(
			'keeps filtered content stable when a controlled close is deferred',
			async ({ onTestFinished }) => {
				globalThis.BASE_UI_ANIMATIONS_DISABLED = false;

				onTestFinished(() => {
					globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
				});

				const style = `
          @keyframes combobox-close-test {
            to {
              opacity: 0;
            }
          }

          .animation-test-popup[data-ending-style] {
            animation: combobox-close-test 10s linear;
          }
        `;

				const Test = svelte`
        	<script lang="ts">
        		import { useTimeout } from '../../../src/base/utils/useTimeout.js';
        		let { style } = $props();
        		let open = $state.raw(true);
        		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
        		const closeTimeout = useTimeout();
        	</script>
        	{@html '<style>' + style + '</style>'}
        	<Combobox.Root items={['Apple', 'Apricot', 'Banana']} open={open} onOpenChange={(nextOpen) => {
                  if (!nextOpen) {
                    closeTimeout.start(50, () => setOpen(false));
                  }
                }}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup data-testid="popup" class="animation-test-popup">
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `;

				const { user } = await render(Test, { props: { style } });
				await user.type(screen.getByTestId('input'), 'ap');
				await user.click(screen.getByRole('option', { name: 'Apple' }));

				const popup = screen.getByTestId('popup');
				await waitFor(() => expect(popup).toHaveAttribute('data-ending-style'));

				expect(screen.getByTestId('input')).toHaveValue('Apple');
				expect(screen.getByRole('option', { name: 'Apple' })).not.toBe(null);
				expect(screen.getByRole('option', { name: 'Apricot' })).not.toBe(null);
			},
		);
	});

	describe('prop: onOpenChange', () => {
		it('fires when opening and closing', async () => {
			const onOpenChange = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onOpenChange } = $props(); </script>
        	<Combobox.Root onOpenChange={onOpenChange}>
        		<Combobox.Input />
        		<Combobox.Trigger>Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onOpenChange } },
			);

			const input = screen.getByRole('combobox');

			await user.click(input);
			await waitFor(() => {
				expect(onOpenChange.mock.calls.length).toBeGreaterThan(0);
			});
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);

			// Close by clicking outside
			await user.click(document.body);
			await waitFor(() => {
				expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
			});
		});
	});

	describe('prop: limit', () => {
		it('keeps the selected index unset when the selected item is outside the rendered limit', async () => {
			const items = ['apple', 'banana', 'cherry', 'date'];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, SelectedIndexProbe } = $props(); </script>
        	<Combobox.Root items={items} limit={2} defaultValue="date">
        		<Combobox.Input />
        		<SelectedIndexProbe />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, SelectedIndexProbe } },
			);

			expect(screen.getByTestId('selected-index')).toHaveTextContent('null');

			await user.click(screen.getByRole('combobox'));

			expect(screen.getAllByRole('option')).toHaveLength(2);
			expect(screen.getByTestId('selected-index')).toHaveTextContent('null');
			expect(screen.getByRole('option', { name: 'apple' })).not.toHaveAttribute('data-highlighted');
			expect(screen.getByRole('option', { name: 'banana' })).not.toHaveAttribute(
				'data-highlighted',
			);
		});

		it('limits the number of items displayed when no groups are used', async () => {
			const items = ['apple', 'banana', 'cherry', 'date', 'elderberry'];
			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} limit={3} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			// Should only show the first 3 items
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'cherry' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'date' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'elderberry' })).toBe(null);
		});

		it('limits the number of items displayed when groups are used', async () => {
			const items = [
				{
					value: 'citrus',
					items: ['orange', 'lemon', 'lime'],
				},
				{
					value: 'berries',
					items: ['strawberry', 'blueberry', 'raspberry'],
				},
			];

			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} limit={4} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(group)}
        							<Combobox.Group items={group.items}>
        								<Combobox.GroupLabel>
        									{group.value}
        								</Combobox.GroupLabel>
        								<Combobox.Collection>
        									{#snippet children(item)}
        										<Combobox.Item value={item}>
        											{item}
        										</Combobox.Item>
        									{/snippet}
        								</Combobox.Collection>
        							</Combobox.Group>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			// Should show first 4 items across groups
			expect(screen.getByRole('option', { name: 'orange' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'lemon' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'lime' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'strawberry' })).not.toBe(null);
			// These should be limited out
			expect(screen.queryByRole('option', { name: 'blueberry' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'raspberry' })).toBe(null);

			// Group labels should still be visible
			expect(screen.getByText('citrus')).not.toBe(null);
			expect(screen.getByText('berries')).not.toBe(null);
		});

		it('respects limit when filtering items', async () => {
			const items = ['apple', 'apricot', 'avocado', 'banana', 'blueberry'];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} limit={2} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			const input = screen.getByTestId('input');

			// Type 'a' to filter items starting with 'a'
			await user.type(input, 'a');
			await flushMicrotasks();

			// Should only show first 2 filtered items
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'apricot' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'avocado' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'blueberry' })).toBe(null);
		});

		it('stops filtering grouped items once the limit is reached', async () => {
			const items = [
				{
					value: 'groupA',
					items: ['banana', 'apple', 'apricot', 'avocado'],
				},
				{
					value: 'groupB',
					items: ['artichoke', 'banana', 'blueberry'],
				},
			];

			const filter = vi.fn((itemValue: string, query: string) => itemValue.startsWith(query));

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items, filter } = $props(); </script>
        	<Combobox.Root items={items} filter={filter} limit={2} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(group)}
        							<Combobox.Group items={group.items}>
        								<Combobox.GroupLabel>
        									{group.value}
        								</Combobox.GroupLabel>
        								<Combobox.Collection>
        									{#snippet children(item)}
        										<Combobox.Item value={item}>
        											{item}
        										</Combobox.Item>
        									{/snippet}
        								</Combobox.Collection>
        							</Combobox.Group>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, filter } },
			);

			filter.mockClear();

			await user.type(screen.getByTestId('input'), 'a');
			await flushMicrotasks();

			const filteredItemValues = filter.mock.calls.map(([itemValue]) => itemValue);

			expect(filteredItemValues).not.toContain('avocado');
			expect(filteredItemValues).not.toContain('artichoke');
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'apricot' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'avocado' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'artichoke' })).toBe(null);
		});

		it('shows all items when limit is -1 (default)', async () => {
			const items = ['apple', 'banana', 'cherry', 'date', 'elderberry'];
			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} limit={-1} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			// Should show all items
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'cherry' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'date' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'elderberry' })).not.toBe(null);
		});

		it('handles limit of 0 gracefully', async () => {
			const items = ['apple', 'banana', 'cherry'];
			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} limit={0} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			// Should show no items
			expect(screen.queryByRole('option', { name: 'apple' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'banana' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'cherry' })).toBe(null);
		});

		it('preserves order of items when applying limit across groups', async () => {
			const items = [
				{
					value: 'groupA',
					items: ['A1', 'A2'],
				},
				{
					value: 'groupB',
					items: ['B1', 'B2', 'B3'],
				},
			];

			await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root items={items} limit={3} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(group)}
        							<Combobox.Group items={group.items}>
        								<Combobox.GroupLabel>Group {group.value.slice(-1)}</Combobox.GroupLabel>
        								<Combobox.Collection>
        									{#snippet children(item)}
        										<Combobox.Item value={item}>
        											{item}
        										</Combobox.Item>
        									{/snippet}
        								</Combobox.Collection>
        							</Combobox.Group>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			// Should show first 3 items in order: A1, A2, B1
			expect(screen.getByRole('option', { name: 'A1' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'A2' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'B1' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'B2' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'B3' })).toBe(null);
		});

		it('does not limit items when not using items prop', async () => {
			await render(
				svelte`
        	<Combobox.Root limit={2} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						<Combobox.Item value="apple">apple</Combobox.Item>
        						<Combobox.Item value="banana">banana</Combobox.Item>
        						<Combobox.Item value="cherry">cherry</Combobox.Item>
        						<Combobox.Item value="date">date</Combobox.Item>
        						<Combobox.Item value="elderberry">elderberry</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			// Should show all items because limit only works with items prop
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'cherry' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'date' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'elderberry' })).not.toBe(null);
		});

		it('updates displayed items when limit changes', async () => {
			const items = ['apple', 'banana', 'cherry', 'date'];
			const { setProps } = await render(
				svelte`
        	<script lang="ts"> let { items, limit } = $props(); </script>
        	<Combobox.Root items={items} {limit} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { items, limit: 2 } },
			);

			// Initially shows 2 items
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'cherry' })).toBe(null);
			expect(screen.queryByRole('option', { name: 'date' })).toBe(null);

			// Update limit to 3
			await setProps({ limit: 3 });
			await flushMicrotasks();

			// Now shows 3 items
			expect(screen.getByRole('option', { name: 'apple' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'banana' })).not.toBe(null);
			expect(screen.getByRole('option', { name: 'cherry' })).not.toBe(null);
			expect(screen.queryByRole('option', { name: 'date' })).toBe(null);
		});
	});

	describe('dialog pattern', () => {
		const fruits = ['Apple', 'Apricot', 'Banana', 'Grape', 'Orange'];
		const asyncFruits = ['apple', 'banana', 'cherry'];

		it.each([
			[false, ''],
			[false, 'Ba'],
			[true, ''],
			[true, 'Ba'],
		] as const)(
			'clears the highlight when a keepMounted dialog closes (multiple=%s, query="%s")',
			async (multiple, query) => {
				const onItemHighlighted = vi.fn();
				const onValueChange = vi.fn();

				const Test = svelte`
        	<script lang="ts">
        		let { multiple, onItemHighlighted, onValueChange } = $props();
        		let open = $state.raw(false);
        		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
        	</script>
        	<Combobox.Root inline multiple={multiple} items={['Apple', 'Banana']} open={open} onOpenChange={setOpen} onItemHighlighted={onItemHighlighted} onValueChange={(value) => {
                onValueChange(value);
                setOpen(false);
              }}>
        		<Dialog.Root open={open} onOpenChange={setOpen}>
        			<Dialog.Trigger>Choose fruit</Dialog.Trigger>
        			<Dialog.Portal keepMounted>
        				<Dialog.Popup aria-label="Fruit chooser" style={{ opacity: open ? 1 : 0, transition: 'opacity 50ms' }}>
        					<Combobox.Input />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        					<Dialog.Close>Done</Dialog.Close>
        				</Dialog.Popup>
        			</Dialog.Portal>
        		</Dialog.Root>
        	</Combobox.Root>
        `;

				const { user } = await render(Test, {
					props: { multiple, onItemHighlighted, onValueChange },
				});
				const trigger = screen.getByRole('button', { name: 'Choose fruit' });
				await user.click(trigger);
				const input = screen.getByRole('combobox');
				await waitFor(() => expect(input).toHaveFocus());
				if (query) {
					await user.type(input, query);
				}
				await user.keyboard(query ? '{ArrowDown}' : '{ArrowDown}{ArrowDown}');
				expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('data-highlighted');
				onItemHighlighted.mockClear();

				await user.keyboard('{Enter}');
				await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
				expect(onValueChange).toHaveBeenLastCalledWith(multiple ? ['Banana'] : 'Banana');
				expect(onItemHighlighted.mock.calls.map(([value]) => value)).toEqual([undefined]);

				async function reopenAndNavigate(closeWithEscape = false) {
					await user.click(trigger);
					await waitFor(() => expect(input).toHaveFocus());
					expect(input).not.toHaveAttribute('aria-activedescendant');
					onValueChange.mockClear();
					await user.keyboard('{Enter}');
					expect(onValueChange).not.toHaveBeenCalled();
					await user.keyboard('{ArrowDown}');
					if (closeWithEscape) {
						await user.keyboard('{Escape}');
					} else {
						await user.click(screen.getByRole('button', { name: 'Done' }));
					}
					await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));
				}

				await reopenAndNavigate(true);
				await reopenAndNavigate();
				await reopenAndNavigate();
			},
		);

		it('clears the highlight when an inline list in an unbound dialog unmounts', async () => {
			await render(
				svelte`
        	<Combobox.Root inline items={['Apple', 'Banana', 'Cherry']}>
        		<Dialog.Root>
        			<Dialog.Trigger>Choose fruit</Dialog.Trigger>
        			<Dialog.Portal>
        				<Dialog.Popup aria-label="Fruit chooser">
        					<Combobox.Input />
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Dialog.Popup>
        			</Dialog.Portal>
        		</Dialog.Root>
        	</Combobox.Root>
        `,
			);

			const trigger = screen.getByRole('button', { name: 'Choose fruit' });
			fireEvent.click(trigger);
			let input = await screen.findByRole('combobox');
			await waitFor(() => expect(input).toHaveFocus());
			fireEvent.keyDown(input, { key: 'ArrowDown' });
			fireEvent.keyDown(input, { key: 'ArrowDown' });
			expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('data-highlighted');

			fireEvent.keyDown(input, { key: 'Escape' });
			await waitFor(() => expect(screen.queryByRole('dialog')).toBe(null));

			fireEvent.click(trigger);
			input = await screen.findByRole('combobox');
			await waitFor(() => expect(input).toHaveFocus());
			expect(input).not.toHaveAttribute('aria-activedescendant');
			fireEvent.keyDown(input, { key: 'ArrowDown' });
			expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-highlighted');
		});

		const AsyncDialogCombobox = svelte`
    	<script lang="ts">
    		let { asyncFruits } = $props();
    		let loading = $state.raw(true);
    		const setLoading = (next: any) => { loading = typeof next === 'function' ? next(loading) : next; };
    		let value = $state.raw<string | null>(null);
    		const setValue = (next: any) => { value = typeof next === 'function' ? next(value) : next; };
    		$effect(() => {
    		const timeout = setTimeout(() => setLoading(false), 0);
    		return () => clearTimeout(timeout);
    		});
    	</script>
    	<Dialog.Root open>
    		<Dialog.Portal>
    			<Dialog.Backdrop />
    			<Dialog.Popup>
    				<form>
    					<label for="name">Name</label>
    					<input id="name" disabled={loading} />
    					<label for="fruit">Fruit</label>
    					<Combobox.Root items={asyncFruits} value={value} onValueChange={setValue} disabled={loading}>
    						<Combobox.Input id="fruit" placeholder="Select fruit..." />
    						<Combobox.Trigger aria-label="Open" />
    						<Combobox.Portal>
    							<Combobox.Positioner>
    								<Combobox.Popup>
    									<Combobox.List>
    										{#snippet item(item: string)}
    											<Combobox.Item value={item}>
    												{item}
    											</Combobox.Item>
    										{/snippet}
    									</Combobox.List>
    								</Combobox.Popup>
    							</Combobox.Positioner>
    						</Combobox.Portal>
    					</Combobox.Root>
    					<button type="button">Cancel</button>
    					<button type="submit" disabled={loading}>Save</button>
    				</form>
    			</Dialog.Popup>
    		</Dialog.Portal>
    	</Dialog.Root>
    `;

		const DialogMultipleCombobox = svelte`
    	<script lang="ts">
    		let { fruits, defaultOpen = true } = $props();
    		let open = $state.raw(defaultOpen);
    		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
    	</script>
    	<Combobox.Root multiple items={fruits} inline>
    		<Dialog.Root open={open} onOpenChange={setOpen}>
    			<Dialog.Trigger>Trigger</Dialog.Trigger>
    			<Dialog.Portal>
    				<Dialog.Popup aria-label="Fruit chooser">
    					<Combobox.Chips>
    						<Combobox.Input data-testid="dialog-input" />
    						<Combobox.List>
    							{#snippet item(item: string)}
    								<Combobox.Item value={item}>
    									{item}
    								</Combobox.Item>
    							{/snippet}
    						</Combobox.List>
    					</Combobox.Chips>
    				</Dialog.Popup>
    			</Dialog.Portal>
    		</Dialog.Root>
    	</Combobox.Root>
    `;

		const DialogSingleCombobox = svelte`
    	<script lang="ts">
    		let { fruits, defaultOpen = true } = $props();
    		let open = $state.raw(defaultOpen);
    		const setOpen = (next: any) => { open = typeof next === 'function' ? next(open) : next; };
    		const inputId = $props.id();
    	</script>
    	<Combobox.Root items={fruits} open={open} onOpenChange={setOpen} inline>
    		<Dialog.Root open={open} onOpenChange={setOpen}>
    			<Dialog.Trigger data-testid="dialog-trigger">
    				<Combobox.Value>
    					{#snippet children(value: string | null)}
    						{#if value == null}
    							Select a fruit
    						{:else}
    							{value}
    						{/if}
    					{/snippet}
    				</Combobox.Value>
    			</Dialog.Trigger>
    			<Dialog.Portal>
    				<Dialog.Popup aria-label="Fruit chooser">
    					<div>
    						<label for={inputId}>Fruit</label>
    						<Combobox.Input id={inputId} data-testid="dialog-input" placeholder="e.g. Apple" />
    					</div>
    					<Combobox.List>
    						{#snippet item(item: string)}
    							<Combobox.Item value={item}>
    								{item}
    							</Combobox.Item>
    						{/snippet}
    					</Combobox.List>
    					<Dialog.Close>Done</Dialog.Close>
    				</Dialog.Popup>
    			</Dialog.Portal>
    		</Dialog.Root>
    	</Combobox.Root>
    `;

		it('does not let pending dialog initial focus steal focus from an async-enabled combobox', async () => {
			// Keep the dialog's initial-focus rAF pending until after the combobox click.
			// The GitHub repro depends on this timing; otherwise the rAF can fire before the click.
			const frameCallbacks = new Map<number, FrameRequestCallback>();
			let frameId = 0;
			const requestAnimationFrameSpy = vi
				.spyOn(window, 'requestAnimationFrame')
				.mockImplementation((callback) => {
					frameId += 1;
					frameCallbacks.set(frameId, callback);
					return frameId;
				});
			const cancelAnimationFrameSpy = vi
				.spyOn(window, 'cancelAnimationFrame')
				.mockImplementation((id) => {
					frameCallbacks.delete(id);
				});

			try {
				const { user } = await render(AsyncDialogCombobox, {
					props: { asyncFruits },
				});

				await waitFor(() => expect(screen.getByLabelText('Fruit')).toBeEnabled());
				await user.click(screen.getByLabelText('Fruit'));

				expect(await screen.findByRole('listbox')).toBeVisible();

				act(() => {
					const callbacks = Array.from(frameCallbacks.values());
					frameCallbacks.clear();
					callbacks.forEach((callback) => callback(performance.now()));
				});

				expect(screen.getByLabelText('Fruit')).toHaveFocus();
				expect(screen.getByRole('listbox')).toBeVisible();
			} finally {
				requestAnimationFrameSpy.mockRestore();
				cancelAnimationFrameSpy.mockRestore();
			}
		});

		describe('multiple', () => {
			it('clears input after filtering, removes filter and highlight', async () => {
				const { user } = await render(DialogMultipleCombobox, { props: { fruits } });

				const input = await screen.findByTestId('dialog-input');

				await user.type(input, 'ap');

				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
				});
				expect(screen.getByRole('option', { name: 'Apple' })).not.toBe(null);
				expect(screen.getByRole('option', { name: 'Apricot' })).not.toBe(null);

				await user.click(screen.getByRole('option', { name: 'Apple' }));

				expect(input).toHaveValue('');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'Banana' })).not.toBe(null);
				});
				expect(input).toHaveAttribute('aria-activedescendant');
			});

			it('still filters after selecting an item', async () => {
				const { user } = await render(DialogMultipleCombobox, { props: { fruits } });

				const input = await screen.findByTestId('dialog-input');

				await user.type(input, 'ap');

				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
				});
				expect(screen.getByRole('option', { name: 'Apple' })).not.toBe(null);
				expect(screen.getByRole('option', { name: 'Apricot' })).not.toBe(null);

				await user.click(screen.getByRole('option', { name: 'Apple' }));

				expect(input).toHaveValue('');
				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'Banana' })).not.toBe(null);
				});
				expect(input).toHaveAttribute('aria-activedescendant');

				await user.type(input, 'ap');

				await waitFor(() => {
					expect(screen.queryByRole('option', { name: 'Banana' })).toBe(null);
				});
			});

			it('retains highlight on selected item when not filtering', async () => {
				const { user } = await render(DialogMultipleCombobox, { props: { fruits } });

				const input = await screen.findByTestId('dialog-input');

				await act(async () => {
					input.focus();
				});

				await user.keyboard('{ArrowDown}');
				await waitFor(() => {
					const apple = screen.getByRole('option', { name: 'Apple' });
					expect(input).toHaveAttribute('aria-activedescendant', apple.id);
				});

				await user.keyboard('{Enter}');

				await waitFor(() => {
					const apple = screen.getByRole('option', { name: 'Apple' });
					expect(input).toHaveAttribute('aria-activedescendant', apple.id);
				});
			});
		});

		describe('single', () => {
			it('closes the dialog after selecting an item and updates the trigger value', async () => {
				const { user } = await render(DialogSingleCombobox, {
					props: { defaultOpen: false, fruits },
				});

				const trigger = screen.getByTestId('dialog-trigger');
				await user.click(trigger);

				await screen.findByRole('dialog', { name: 'Fruit chooser' });
				const input = await screen.findByTestId('dialog-input');

				await user.type(input, 'ap');
				await user.click(screen.getByRole('option', { name: 'Apple' }));

				await waitFor(() => {
					expect(screen.queryByRole('dialog', { name: 'Fruit chooser' })).toBe(null);
				});

				await waitFor(() => {
					expect(trigger).toHaveTextContent('Apple');
				});
			});

			it('clears the filter input when re-opening after a selection', async () => {
				const { user } = await render(DialogSingleCombobox, {
					props: { defaultOpen: false, fruits },
				});

				const trigger = screen.getByTestId('dialog-trigger');
				await user.click(trigger);

				await screen.findByRole('dialog', { name: 'Fruit chooser' });
				const input = await screen.findByTestId('dialog-input');

				await user.type(input, 'ap');
				await user.click(screen.getByRole('option', { name: 'Apple' }));

				await waitFor(() => {
					expect(screen.queryByRole('dialog', { name: 'Fruit chooser' })).toBe(null);
				});

				await user.click(trigger);

				await screen.findByRole('dialog', { name: 'Fruit chooser' });
				const reopenedInput = await screen.findByTestId('dialog-input');

				expect(reopenedInput).toHaveValue('');
				await screen.findByRole('option', { name: 'Banana' });
			});

			it('restores highlight when the input regains focus', async () => {
				const { user } = await render(DialogSingleCombobox, { props: { fruits } });

				const input = await screen.findByTestId('dialog-input');

				await act(async () => {
					input.focus();
				});

				await user.keyboard('{ArrowDown}');

				const apple = screen.getByRole('option', { name: 'Apple' });

				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', apple.id);
				});
				expect(apple).toHaveAttribute('data-highlighted');

				const done = screen.getByRole('button', { name: 'Done' });
				fireEvent.blur(input, { relatedTarget: done });
				fireEvent.focus(done);
				await flushMicrotasks();

				expect(input).not.toHaveAttribute('aria-activedescendant');
				expect(apple).not.toHaveAttribute('data-highlighted');

				fireEvent.blur(done, { relatedTarget: input });
				fireEvent.focus(input);

				await waitFor(() => {
					expect(input).toHaveAttribute('aria-activedescendant', apple.id);
				});
				expect(apple).toHaveAttribute('data-highlighted');
			});
		});
	});

	describe('Form', () => {
		const { render: renderFakeTimers, clock } = createRenderer({
			clockOptions: {
				shouldAdvanceTime: true,
			},
		});

		clock.withFakeTimers();

		it('submits stringified value to onFormSubmit when itemToStringValue is provided', async () => {
			const items = [
				{ code: 'US', label: 'United States' },
				{ code: 'CA', label: 'Canada' },
			];
			const handleFormSubmit = vi.fn();

			const { user } = await renderFakeTimers(
				svelte`
        	<script lang="ts"> let { handleFormSubmit, items } = $props(); </script>
        	<Form onFormSubmit={handleFormSubmit}>
        		<Field.Root name="country">
        			<Combobox.Root items={items} itemToStringLabel={(item) => item.label} itemToStringValue={(item) => item.code} defaultValue={items[0]}>
        				<Combobox.Input />
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.List>
        								{#snippet item(item: (typeof items)[number])}
        									<Combobox.Item value={item}>
        										{item.label}
        									</Combobox.Item>
        								{/snippet}
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
				{ props: { handleFormSubmit, items } },
			);

			await user.click(screen.getByText('Submit'));

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0][0]).toEqual({ country: 'US' });
		});

		it.skipIf(isJSDOM)('submits to an external form when `form` is provided', async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				const formData = new FormData(event.currentTarget);
				return formData.get('country');
			});

			const items = [
				{ code: 'US', label: 'United States' },
				{ code: 'CA', label: 'Canada' },
			];

			await render(
				svelte`
        	<script lang="ts"> let { submitSpy, items } = $props(); </script>
        	<form id="external-form" onsubmit={submitSpy}>
        		<button type="submit">Submit</button>
        	</form>
        	<Combobox.Root name="country" form="external-form" items={items} itemToStringLabel={(item) => item.label} itemToStringValue={(item) => item.code} defaultValue={items[0]}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: (typeof items)[number])}
        							<Combobox.Item value={item}>
        								{item.label}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { submitSpy, items } },
			);

			fireEvent.click(screen.getByRole('button'));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe('US');
		});

		it.skipIf(isJSDOM)(
			'submits multiple values to an external form when `form` is provided',
			async () => {
				const submitSpy = vi.fn((event: SubmitEvent) => {
					event.preventDefault();
					const formData = new FormData(event.currentTarget);
					return formData.getAll('countries');
				});

				const items = [
					{ code: 'US', label: 'United States' },
					{ code: 'CA', label: 'Canada' },
					{ code: 'AU', label: 'Australia' },
				];

				await render(
					svelte`
          	<script lang="ts"> let { submitSpy, items } = $props(); </script>
          	<form id="external-form" onsubmit={submitSpy}>
          		<button type="submit">Submit</button>
          	</form>
          	<Combobox.Root multiple name="countries" form="external-form" items={items} itemToStringLabel={(item) => item.label} itemToStringValue={(item) => item.code} defaultValue={[items[0], items[2]]}>
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: (typeof items)[number])}
          							<Combobox.Item value={item}>
          								{item.label}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { submitSpy, items } },
				);

				fireEvent.click(screen.getByRole('button'));

				expect(submitSpy.mock.calls.length).toBe(1);
				expect(submitSpy.mock.results.at(-1)?.value).toEqual(['US', 'AU']);
			},
		);

		describe('serialization for object values', () => {
			const items = [
				{ value: 'US', label: 'United States' },
				{ value: 'CA', label: 'Canada' },
				{ value: 'AU', label: 'Australia' },
			];

			it('serializes {value,label} objects using their value field', async () => {
				await render(
					svelte`
          	<script lang="ts"> let { items } = $props(); </script>
          	<Combobox.Root name="country" items={items} itemToStringLabel={(item) => item.label} defaultValue={items[1]}>
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: { value: string; label: string })}
          							<Combobox.Item value={item}>
          								{item.label}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items } },
				);

				const hiddenInput = screen.getByDisplayValue('CA');
				expect(hiddenInput.tagName).toBe('INPUT');
				expect(hiddenInput).toHaveAttribute('name', 'country');
			});

			it('serializes multiple {value,label} objects into multiple hidden inputs', async () => {
				const values = [items[0], items[2]];
				const { container } = await render(
					svelte`
          	<script lang="ts"> let { items, values } = $props(); </script>
          	<Combobox.Root name="countries" items={items} itemToStringLabel={(item) => item.label} multiple defaultValue={values}>
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: { value: string; label: string })}
          							<Combobox.Item value={item}>
          								{item.label}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { items, values } },
				);

				// eslint-disable-next-line testing-library/no-container -- Can't avoid container here. A better test would be checking form submission.
				const hiddenInputs = container.querySelectorAll('input[name="countries"]');
				expect(hiddenInputs).toHaveLength(values.length);
				values.forEach((item, index) => {
					expect(hiddenInputs[index]).toHaveValue(item.value);
				});
			});

			it('falls back to itemToStringValue when object lacks value', async () => {
				const codeItems = [
					{ code: 'US', name: 'United States' },
					{ code: 'CA', name: 'Canada' },
					{ code: 'AU', name: 'Australia' },
				];

				const { container } = await render(
					svelte`
          	<script lang="ts"> let { codeItems } = $props(); </script>
          	<Combobox.Root name="country" items={codeItems} itemToStringLabel={(item) => item.name} itemToStringValue={(item) => item.code} defaultValue={codeItems[0]}>
          		<Combobox.Input />
          		<Combobox.Portal>
          			<Combobox.Positioner>
          				<Combobox.Popup>
          					<Combobox.List>
          						{#snippet item(item: { code: string; name: string })}
          							<Combobox.Item value={item}>
          								{item.name}
          							</Combobox.Item>
          						{/snippet}
          					</Combobox.List>
          				</Combobox.Popup>
          			</Combobox.Positioner>
          		</Combobox.Portal>
          	</Combobox.Root>
          `,
					{ props: { codeItems } },
				);

				// eslint-disable-next-line testing-library/no-container -- Can't avoid container here. A better test would be checking form submission.
				const hiddenInput = container.querySelector('input[name="country"]');
				expect(hiddenInput).toHaveValue('US');
			});
		});

		it('triggers native HTML validation on submit', async () => {
			const { user } = await render(
				svelte`
        	<Form>
        		<Field.Root name="test" data-testid="field">
        			<Combobox.Root required>
        				<Combobox.Input data-testid="input" />
        				<Combobox.Portal>
        					<Combobox.Positioner />
        				</Combobox.Portal>
        			</Combobox.Root>
        			<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
			);

			const submit = screen.getByText('Submit');

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(submit);

			const error = screen.getByTestId('error');
			expect(error).toHaveTextContent('required');
		});

		it('focuses trigger and surfaces errors when input is inside popup', async () => {
			ignoreActWarnings();

			let submittedCalls = 0;

			const handleSubmit: (event: SubmitEvent) => void = (event) => {
				event.preventDefault();
				submittedCalls += 1;
			};

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleSubmit } = $props(); </script>
        	<Form onsubmit={handleSubmit}>
        		<Field.Root name="combobox">
        			<Combobox.Root required>
        				<Combobox.Trigger data-testid="trigger">
        					<Combobox.Value />
        				</Combobox.Trigger>
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.Input>
        								{#snippet render({ children, ...props })}
        									<Input {...props} data-testid="input">
        										{@render children?.()}
        									</Input>
        								{/snippet}
        							</Combobox.Input>
        							<Combobox.List>
        								<Combobox.Item value="a">a</Combobox.Item>
        								<Combobox.Item value="b">b</Combobox.Item>
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        			<Field.Error match="valueMissing" data-testid="error">required</Field.Error>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
				{ props: { handleSubmit } },
			);

			expect(screen.queryByTestId('error')).toBe(null);

			await user.click(screen.getByText('Submit'));

			expect(submittedCalls).toBe(0);

			const trigger = screen.getByTestId('trigger');

			await waitFor(() => expect(trigger).toHaveFocus());
			expect(trigger).toHaveAttribute('data-invalid', '');

			const error = screen.getByTestId('error');
			expect(error).toHaveTextContent('required');

			await user.click(trigger);

			const input = await screen.findByTestId('input');
			expect(input).not.toHaveAttribute('data-invalid');
		});

		it('submits when input renders a field-aware input', async () => {
			const handleFormSubmit = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleFormSubmit } = $props(); </script>
        	<Form onFormSubmit={handleFormSubmit}>
        		<Field.Root name="country">
        			<Combobox.Root items={['France', 'Germany']} required>
        				<Combobox.Input>
        					{#snippet render({ children, ...props })}
        						<Input {...props} data-testid="input">
        							{@render children?.()}
        						</Input>
        					{/snippet}
        				</Combobox.Input>
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.List>
        								{#snippet item(item: string)}
        									<Combobox.Item value={item}>
        										{item}
        									</Combobox.Item>
        								{/snippet}
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
				{ props: { handleFormSubmit } },
			);

			const input = screen.getByTestId('input');
			expect(input).toHaveAttribute('name', 'country');

			await user.click(input);
			await user.click(screen.getByRole('option', { name: 'France' }));
			await user.click(screen.getByText('Submit'));

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0][0]).toEqual({ country: 'France' });
		});

		it('submits when input inside popup renders a field-aware input', async () => {
			const handleFormSubmit = vi.fn();

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleFormSubmit } = $props(); </script>
        	<Form onFormSubmit={handleFormSubmit}>
        		<Field.Root name="country">
        			<Combobox.Root items={['France', 'Germany']} required>
        				<Combobox.Trigger>
        					<Combobox.Value />
        				</Combobox.Trigger>
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.Input>
        								{#snippet render({ children, ...props })}
        									<Input {...props} data-testid="input">
        										{@render children?.()}
        									</Input>
        								{/snippet}
        							</Combobox.Input>
        							<Combobox.List>
        								{#snippet item(item: string)}
        									<Combobox.Item value={item}>
        										{item}
        									</Combobox.Item>
        								{/snippet}
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
				{ props: { handleFormSubmit } },
			);

			await user.click(screen.getByRole('combobox'));
			const input = await screen.findByTestId('input');
			expect(input).not.toHaveAttribute('name');

			await user.click(screen.getByRole('option', { name: 'France' }));

			const hiddenInput = screen.getByRole('textbox', { hidden: true });
			expect(hiddenInput).toHaveAttribute('name', 'country');
			expect(hiddenInput).toHaveValue('France');

			await user.click(screen.getByText('Submit'));

			expect(handleFormSubmit.mock.calls.length).toBe(1);
			expect(handleFormSubmit.mock.calls[0][0]).toEqual({ country: 'France' });
		});

		it('clears external errors on change', async () => {
			const { user } = await renderFakeTimers(
				svelte`
        	<Form errors={{
            combobox: 'test',
          }}>
        		<Field.Root name="combobox">
        			<Combobox.Root>
        				<Combobox.Input data-testid="input" />
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.List>
        								<Combobox.Item value="a">a</Combobox.Item>
        								<Combobox.Item value="b">b</Combobox.Item>
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        			<Field.Error data-testid="error" />
        		</Field.Root>
        	</Form>
        `,
			);

			expect(screen.getByTestId('error')).toHaveTextContent('test');

			const input = screen.getByTestId('input');
			expect(input).toHaveAttribute('aria-invalid', 'true');

			await user.click(input);
			await flushMicrotasks();

			const option = screen.getByRole('option', { name: 'b' });
			await clock.tick(200);
			await user.click(option);

			expect(screen.queryByTestId('error')).toBe(null);
			expect(input).not.toHaveAttribute('aria-invalid');
		});

		it('submits on Enter when no item is highlighted (does not prevent)', async () => {
			let submittedCalls = 0;

			const handleSubmit: (event: SubmitEvent) => void = (event) => {
				event.preventDefault();
				submittedCalls += 1;
			};

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleSubmit } = $props(); </script>
        	<Form onsubmit={handleSubmit}>
        		<Field.Root name="q">
        			<Combobox.Root items={['apple', 'banana']} openOnInputClick>
        				<Combobox.Input />
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.List>
        								{#snippet item(item)}
        									<Combobox.Item value={item}>
        										{item}
        									</Combobox.Item>
        								{/snippet}
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
				{ props: { handleSubmit } },
			);

			const input = screen.getByRole('combobox');
			await user.click(input);
			// No navigation, so nothing highlighted
			await user.keyboard('{Enter}');

			expect(submittedCalls).toBe(1);
		});

		it('prevents submit on Enter when an item is highlighted', async () => {
			let submittedCalls = 0;

			const handleSubmit: (event: SubmitEvent) => void = (event) => {
				event.preventDefault();
				submittedCalls += 1;
			};

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { handleSubmit } = $props(); </script>
        	<Form onsubmit={handleSubmit}>
        		<Field.Root name="q">
        			<Combobox.Root items={['alpha', 'beta']} openOnInputClick>
        				<Combobox.Input />
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.List>
        								{#snippet item(item)}
        									<Combobox.Item value={item}>
        										{item}
        									</Combobox.Item>
        								{/snippet}
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        		</Field.Root>
        		<button type="submit">Submit</button>
        	</Form>
        `,
				{ props: { handleSubmit } },
			);

			const input = screen.getByRole('combobox');
			await user.click(input);
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			expect(submittedCalls).toBe(0);
		});
	});

	describe('Field', () => {
		const { render: renderFakeTimers, clock } = createRenderer({
			clockOptions: {
				shouldAdvanceTime: true,
			},
		});

		clock.withFakeTimers();

		it('should receive disabled prop from Field.Root', async () => {
			await render(
				svelte`
        	<Field.Root disabled>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			expect(input).toHaveAttribute('disabled');

			const trigger = screen.getByTestId('trigger');
			expect(trigger).toHaveAttribute('disabled');
		});

		it('should receive name prop from Field.Root', async () => {
			await render(
				svelte`
        	<Field.Root name="field-combobox">
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const hiddenInput = screen.getByRole('textbox', { hidden: true });
			expect(hiddenInput).toHaveAttribute('name', 'field-combobox');
		});

		it('Field.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id', async () => {
			await render(
				svelte`
        	<Field.Root>
        		<Field.Label data-testid="label">Search</Field.Label>
        		<Combobox.Root>
        			<Combobox.Trigger data-testid="trigger" id="x-id">Open</Combobox.Trigger>
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.Input />
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const label = screen.getByTestId<HTMLLabelElement>('label');
			const trigger = screen.getByTestId('trigger');

			await waitFor(() => {
				expect(trigger).toHaveAttribute('aria-labelledby', label.id);
			});
			expect(trigger).toHaveAttribute('id', 'x-id');
		});

		it('does not apply validation ARIA attributes to input inside popup', async () => {
			const { user } = await render(
				svelte`
        	<Field.Root invalid>
        		<Combobox.Root>
        			<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.Input data-testid="input" />
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<Field.Description data-testid="description" />
        		<Field.Error data-testid="error" match />
        	</Field.Root>
        `,
			);

			const trigger = screen.getByTestId('trigger');
			const description = screen.getByTestId('description');
			const error = screen.getByTestId('error');
			const triggerDescribedBy = trigger.getAttribute('aria-describedby');

			expect(trigger).toHaveAttribute('aria-invalid', 'true');
			expect(triggerDescribedBy).toContain(description.id);
			expect(triggerDescribedBy).toContain(error.id);

			await user.click(trigger);

			const input = await screen.findByTestId('input');

			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('aria-describedby');
			expect(input).not.toHaveAttribute('data-valid');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-touched');
			expect(input).not.toHaveAttribute('data-dirty');
			expect(input).not.toHaveAttribute('data-filled');
			expect(input).not.toHaveAttribute('data-focused');
		});

		it('Combobox.Label links to Combobox.Trigger when input is inside popup and trigger has an explicit id', async () => {
			await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Label data-testid="label">Search</Combobox.Label>
        		<Combobox.Trigger data-testid="trigger" id="x-id">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input />
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const label = screen.getByTestId<HTMLDivElement>('label');
			const trigger = screen.getByTestId('trigger');

			await waitFor(() => {
				expect(trigger).toHaveAttribute('aria-labelledby', label.id);
			});
			expect(trigger).toHaveAttribute('id', 'x-id');
		});

		it('Combobox.Label focuses trigger without opening when input is inside popup', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Label data-testid="label">Search</Combobox.Label>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input />
        					<Combobox.List>
        						<Combobox.Item value="a">a</Combobox.Item>
        						<Combobox.Item value="b">b</Combobox.Item>
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await user.click(screen.getByTestId('label'));

			expect(screen.getByTestId('trigger')).toHaveFocus();
			expect(screen.queryByRole('dialog')).toBe(null);
		});

		it('[data-touched]', async () => {
			await render(
				svelte`
        	<Field.Root>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="">Select</Combobox.Item>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			expect(input).not.toHaveAttribute('data-dirty');
			expect(trigger).not.toHaveAttribute('data-dirty');

			fireEvent.focus(input);
			fireEvent.blur(input);

			await flushMicrotasks();

			expect(input).toHaveAttribute('data-touched', '');
			expect(trigger).toHaveAttribute('data-touched', '');
		});

		it('[data-dirty]', async () => {
			const { user } = await renderFakeTimers(
				svelte`
        	<Field.Root>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="">Select</Combobox.Item>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			expect(input).not.toHaveAttribute('data-dirty');
			expect(trigger).not.toHaveAttribute('data-dirty');

			await user.click(input);
			await flushMicrotasks();
			await clock.tick(200);

			const option = screen.getByRole('option', { name: 'Option 1' });

			// Arrow Down to focus the Option 1
			await user.keyboard('{ArrowDown}');
			await user.click(option);
			await flushMicrotasks();

			expect(input).toHaveAttribute('data-dirty', '');
			expect(trigger).toHaveAttribute('data-dirty', '');
		});

		it('removes [data-dirty] in multiple mode after returning to the initial value', async () => {
			const { user } = await render(
				svelte`
        	<Field.Root>
        		<Combobox.Root multiple defaultOpen defaultValue={['a']}>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');
			const optionB = screen.getByRole('option', { name: 'b' });

			expect(input).not.toHaveAttribute('data-dirty');
			expect(trigger).not.toHaveAttribute('data-dirty');

			await user.click(optionB);

			await waitFor(() => {
				expect(input).toHaveAttribute('data-dirty', '');
			});
			await waitFor(() => {
				expect(trigger).toHaveAttribute('data-dirty', '');
			});

			await user.click(optionB);

			await waitFor(() => {
				expect(input).not.toHaveAttribute('data-dirty');
			});
			await waitFor(() => {
				expect(trigger).not.toHaveAttribute('data-dirty');
			});
		});

		it('removes [data-dirty] when an equal object value is reselected (different reference)', async () => {
			const options = [
				{ id: 'a', label: 'a' },
				{ id: 'b', label: 'b' },
			];

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { options } = $props(); </script>
        	<Field.Root>
        		<Combobox.Root multiple defaultOpen items={options} defaultValue={[{ id: 'a', label: 'a' }]} itemToStringLabel={(item) => item.label} itemToStringValue={(item) => item.id} isItemEqualToValue={(item, value) => item.id === value.id}>
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							{#snippet item(item)}
        								<Combobox.Item value={item}>
        									{item.label}
        								</Combobox.Item>
        							{/snippet}
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
				{ props: { options } },
			);

			const trigger = screen.getByTestId('trigger');

			expect(trigger).not.toHaveAttribute('data-dirty');

			await user.click(screen.getByRole('option', { name: 'a' }));

			await waitFor(() => {
				expect(trigger).toHaveAttribute('data-dirty', '');
			});

			// Reselecting adds the item's object, a different reference than the initial value. The field
			// only returns to pristine if the dirty check compares via the provided comparator rather
			// than by reference.
			await user.click(screen.getByRole('option', { name: 'a' }));

			await waitFor(() => {
				expect(trigger).not.toHaveAttribute('data-dirty');
			});
		});

		it('keeps [data-dirty] when the same values are reselected in a different order', async () => {
			const { user } = await render(
				svelte`
        	<Field.Root>
        		<Combobox.Root multiple defaultOpen defaultValue={['a', 'b']}>
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="a">a</Combobox.Item>
        							<Combobox.Item value="b">b</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const trigger = screen.getByTestId('trigger');

			expect(trigger).not.toHaveAttribute('data-dirty');

			// Deselect 'a' -> ['b'].
			await user.click(screen.getByRole('option', { name: 'a' }));
			await waitFor(() => {
				expect(trigger).toHaveAttribute('data-dirty', '');
			});

			// Reselect 'a' -> ['b', 'a']. The set matches the initial value but the order differs.
			// Order is significant (it is preserved in form submission and compared element-by-element),
			// so the field stays dirty.
			await user.click(screen.getByRole('option', { name: 'a' }));
			expect(trigger).toHaveAttribute('data-dirty', '');
		});

		describe('[data-filled]', () => {
			it('adds [data-filled] attribute when filled', async () => {
				const { user } = await renderFakeTimers(
					svelte`
          	<Field.Root>
          		<Combobox.Root>
          			<Combobox.Input data-testid="input" />
          			<Combobox.Trigger data-testid="trigger" />
          			<Combobox.Portal>
          				<Combobox.Positioner>
          					<Combobox.Popup>
          						<Combobox.List>
          							<Combobox.Item value="">Select</Combobox.Item>
          							<Combobox.Item value="1">Option 1</Combobox.Item>
          						</Combobox.List>
          					</Combobox.Popup>
          				</Combobox.Positioner>
          			</Combobox.Portal>
          		</Combobox.Root>
          	</Field.Root>
          `,
				);

				const input = screen.getByTestId('input');
				const trigger = screen.getByTestId('trigger');

				expect(input).not.toHaveAttribute('data-filled');
				expect(trigger).not.toHaveAttribute('data-filled');

				await user.click(input);
				await flushMicrotasks();
				await clock.tick(200);

				const option = screen.getByRole('option', { name: 'Option 1' });

				// Arrow Down to focus the Option 1
				await user.keyboard('{ArrowDown}');
				await user.click(option);
				await flushMicrotasks();

				expect(input).toHaveAttribute('data-filled', '');
				expect(trigger).toHaveAttribute('data-filled', '');

				await user.click(input);

				await flushMicrotasks();

				const listbox = screen.getByRole('listbox');

				expect(listbox).not.toHaveAttribute('data-filled');
			});

			it('adds [data-filled] attribute when already filled', async () => {
				await render(
					svelte`
          	<Field.Root>
          		<Combobox.Root defaultValue="1">
          			<Combobox.Input data-testid="input" />
          			<Combobox.Trigger data-testid="trigger" />
          			<Combobox.Portal>
          				<Combobox.Positioner>
          					<Combobox.Popup>
          						<Combobox.List>
          							<Combobox.Item value="1">Option 1</Combobox.Item>
          						</Combobox.List>
          					</Combobox.Popup>
          				</Combobox.Positioner>
          			</Combobox.Portal>
          		</Combobox.Root>
          	</Field.Root>
          `,
				);

				const input = screen.getByTestId('input');
				const trigger = screen.getByTestId('trigger');

				expect(input).toHaveAttribute('data-filled');
				expect(trigger).toHaveAttribute('data-filled');
			});
		});

		it('[data-focused]', async () => {
			await render(
				svelte`
        	<Field.Root>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="">Select</Combobox.Item>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			expect(input).not.toHaveAttribute('data-focused');
			expect(trigger).not.toHaveAttribute('data-focused');

			fireEvent.focus(input);

			expect(input).toHaveAttribute('data-focused', '');
			expect(trigger).toHaveAttribute('data-focused', '');

			fireEvent.blur(input);

			expect(input).not.toHaveAttribute('data-focused');
			expect(trigger).not.toHaveAttribute('data-focused');
		});

		describe('[data-focused] without a blur event', () => {
			const Comboboxes = svelte`
      	<script lang="ts">
      		let { firstMounted = true, firstDisabled = false } = $props();
      	</script>
      	<Field.Root data-testid="field">
      		{#if firstMounted}
      			<Combobox.Root disabled={firstDisabled}>
      				<Combobox.Input data-testid="first" />
      			</Combobox.Root>
      		{/if}
      	</Field.Root>
      `;

			it('is removed when the focused input becomes disabled', async () => {
				const { setProps } = await render(Comboboxes);

				const input = screen.getByTestId('first');
				act(() => {
					input.focus();
				});

				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstDisabled: true });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
				expect(input).not.toHaveAttribute('data-focused');
			});

			it('is removed when the focused input unmounts', async () => {
				const { setProps } = await render(Comboboxes);

				act(() => {
					screen.getByTestId('first').focus();
				});

				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ firstMounted: false });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});

			const Triggers = svelte`
      	<script lang="ts">
      		let { disabled = false, mounted = true } = $props();
      	</script>
      	<Field.Root data-testid="field">
      		<Combobox.Root disabled={disabled}>
      			{#if mounted}
      				<Combobox.Trigger data-testid="trigger" />
      			{/if}
      		</Combobox.Root>
      	</Field.Root>
      `;

			it('is removed when the focused trigger becomes disabled', async () => {
				const { setProps } = await render(Triggers);

				const trigger = screen.getByTestId('trigger');
				act(() => {
					trigger.focus();
				});

				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ disabled: true });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
				expect(trigger).not.toHaveAttribute('data-focused');
			});

			it('is removed when the focused trigger unmounts', async () => {
				const { setProps } = await render(Triggers);

				act(() => {
					screen.getByTestId('trigger').focus();
				});

				expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');

				await setProps({ mounted: false });

				expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
			});
		});

		it('does not mark as touched when focus moves into the popup', async () => {
			const validateSpy = vi.fn(() => 'error');

			await render(
				svelte`
        	<script lang="ts"> let { validateSpy } = $props(); </script>
        	<Field.Root validationMode="onBlur" validate={validateSpy}>
        		<Combobox.Root>
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        	<button data-testid="outside">Outside</button>
        `,
				{ props: { validateSpy } },
			);

			const trigger = screen.getByTestId('trigger');

			fireEvent.focus(trigger);
			fireEvent.click(trigger);

			await flushMicrotasks();

			const popup = screen.getByRole('dialog');

			fireEvent.blur(trigger, { relatedTarget: popup });
			fireEvent.focus(popup);

			await flushMicrotasks();

			expect(validateSpy.mock.calls.length).toBe(0);
			expect(trigger).toHaveAttribute('data-focused', '');
			expect(trigger).not.toHaveAttribute('data-touched');
			expect(trigger).not.toHaveAttribute('aria-invalid');
		});

		it('validates when the popup is blurred', async () => {
			const validateSpy = vi.fn(() => 'error');

			await render(
				svelte`
        	<script lang="ts"> let { validateSpy } = $props(); </script>
        	<Field.Root validationMode="onBlur" validate={validateSpy}>
        		<Combobox.Root>
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        	<button data-testid="outside">Outside</button>
        `,
				{ props: { validateSpy } },
			);

			const trigger = screen.getByTestId('trigger');
			const outside = screen.getByTestId('outside');

			fireEvent.focus(trigger);
			fireEvent.click(trigger);

			await flushMicrotasks();

			const popup = screen.getByRole('dialog');

			fireEvent.blur(trigger, { relatedTarget: popup });
			fireEvent.focus(popup);

			fireEvent.blur(popup, { relatedTarget: outside });
			fireEvent.focus(outside);

			await waitFor(() => {
				expect(validateSpy.mock.calls.length).toBe(1);
			});

			expect(trigger).toHaveAttribute('data-touched', '');
			expect(trigger).not.toHaveAttribute('data-focused');
			expect(trigger).toHaveAttribute('aria-invalid', 'true');
		});

		it('[data-invalid]', async () => {
			await render(
				svelte`
        	<Field.Root invalid>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			expect(input).toHaveAttribute('data-invalid', '');
			expect(trigger).toHaveAttribute('data-invalid', '');
		});

		it('[data-valid]', async () => {
			const { user } = await render(
				svelte`
        	<Field.Root validationMode="onBlur">
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" required />
        			<Combobox.Trigger data-testid="trigger" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');
			const trigger = screen.getByTestId('trigger');

			expect(input).not.toHaveAttribute('data-valid');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(trigger).not.toHaveAttribute('data-valid');
			expect(trigger).not.toHaveAttribute('data-invalid');

			// Select an option to produce a valid value, then blur to commit
			fireEvent.focus(input);
			await user.click(input);
			const option = await screen.findByRole('option', { name: 'Option 1' });

			await user.click(option);
			fireEvent.blur(input);

			await waitFor(() => expect(input).toHaveAttribute('data-valid', ''));
			expect(trigger).toHaveAttribute('data-valid', '');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(trigger).not.toHaveAttribute('data-invalid');
		});

		it('prop: validate', async () => {
			await render(
				svelte`
        	<Field.Root validationMode="onBlur" validate={() => 'error'}>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner />
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');

			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.focus(input);
			fireEvent.blur(input);

			await flushMicrotasks();

			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('passes raw value to validate when itemToStringValue is provided', async () => {
			const items = [
				{ code: 'US', label: 'United States' },
				{ code: 'CA', label: 'Canada' },
			];
			const validateSpy = vi.fn((value: unknown) => {
				expect(value).toBe(items[0]);
				return 'error';
			});

			await render(
				svelte`
        	<script lang="ts"> let { validateSpy, items } = $props(); </script>
        	<Field.Root validationMode="onBlur" validate={validateSpy}>
        		<Combobox.Root items={items} defaultValue={items[0]} itemToStringLabel={(item) => item.label} itemToStringValue={(item) => item.code}>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner />
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
				{ props: { validateSpy, items } },
			);

			const input = screen.getByTestId('input');

			fireEvent.focus(input);
			fireEvent.blur(input);

			await waitFor(() => {
				expect(validateSpy.mock.calls.length).toBe(1);
			});
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('prop: validationMode=onSubmit', async () => {
			const { user } = await render(
				svelte`
        	<Form>
        		<Field.Root validate={(val) => (val === 'a' ? 'error' : null)}>
        			<Combobox.Root required>
        				<Combobox.Input data-testid="input" />
        				<Combobox.Clear data-testid="clear" keepMounted />
        				<Combobox.Portal>
        					<Combobox.Positioner>
        						<Combobox.Popup>
        							<Combobox.List>
        								<Combobox.Item value="a">a</Combobox.Item>
        								<Combobox.Item value="b">b</Combobox.Item>
        							</Combobox.List>
        						</Combobox.Popup>
        					</Combobox.Positioner>
        				</Combobox.Portal>
        			</Combobox.Root>
        		</Field.Root>
        		<button type="submit">submit</button>
        	</Form>
        `,
			);

			const input = screen.getByTestId('input');
			expect(input).not.toHaveAttribute('aria-invalid');

			await user.click(screen.getByText('submit'));
			expect(input).toHaveAttribute('aria-invalid', 'true');

			await user.click(input);

			await user.keyboard('{ArrowDown}');
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			expect(input).not.toHaveAttribute('aria-invalid');

			const clear = screen.getByTestId('clear');
			await user.click(clear);

			expect(document.activeElement).toBe(input);
			await user.keyboard('{Tab}');

			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		// flaky in real browser
		it.skipIf(!isJSDOM)('prop: validationMode=onChange', async () => {
			const { user } = await render(
				svelte`
        	<Field.Root validationMode="onChange" validate={(value) => {
            return value === '1' ? 'error' : null;
          }}>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');

			expect(input).not.toHaveAttribute('aria-invalid');

			await user.click(input);

			await flushMicrotasks();

			// Arrow Down to focus the Option 1
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		// flaky in real browser
		it.skipIf(!isJSDOM)('prop: validationMode=onBlur', async () => {
			const { user } = await render(
				svelte`
        	<Field.Root validationMode="onBlur" validate={(value) => {
            return value === '1' ? 'error' : null;
          }}>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner>
        					<Combobox.Popup>
        						<Combobox.List>
        							<Combobox.Item value="1">Option 1</Combobox.Item>
        						</Combobox.List>
        					</Combobox.Popup>
        				</Combobox.Positioner>
        			</Combobox.Portal>
        		</Combobox.Root>
        		<Field.Error data-testid="error" />
        	</Field.Root>
        `,
			);

			const input = screen.getByTestId('input');

			expect(input).not.toHaveAttribute('aria-invalid');

			await user.click(input);

			await flushMicrotasks();

			// Arrow Down to focus the Option 1
			await user.keyboard('{ArrowDown}');
			await user.keyboard('{Enter}');

			// Selecting an item must not validate until the input is blurred.
			expect(input).not.toHaveAttribute('aria-invalid');

			fireEvent.blur(input);

			await flushMicrotasks();

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-invalid', 'true');
			});
		});

		it('Field.Label', async () => {
			await render(
				svelte`
        	<Field.Root>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" />
        			<Combobox.Portal>
        				<Combobox.Positioner />
        			</Combobox.Portal>
        		</Combobox.Root>
        		<Field.Label data-testid="label" nativeLabel={false}>
        			{#snippet render({ children, ...props })}
        				<span {...props}>
        					{@render children?.()}
        				</span>
        			{/snippet}
        		</Field.Label>
        	</Field.Root>
        `,
			);

			expect(screen.getByTestId('input')).toHaveAttribute(
				'aria-labelledby',
				screen.getByTestId('label').id,
			);
		});

		it('Combobox.Label does not label Combobox.Input and warns when input is the form control', async () => {
			const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

			await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Label data-testid="label" />
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner />
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			await waitFor(() => {
				expect(errorSpy.mock.calls.length).toBe(1);
			});

			expect(errorSpy.mock.calls[0][0]).toContain(
				'Base UI: <Combobox.Label> labels <Combobox.Trigger> only.',
			);
			expect(screen.getByTestId('input')).not.toHaveAttribute('aria-labelledby');
			errorSpy.mockRestore();
		});

		it('does not set fallback aria-labelledby when no label is rendered', async () => {
			await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Input data-testid="input" aria-label="Search" />
        		<Combobox.Portal>
        			<Combobox.Positioner />
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			// Label registration runs in effects inside the awaited, act-wrapped render, so any
			// fallback would already be set here.
			expect(screen.getByTestId('input')).not.toHaveAttribute('aria-labelledby');
		});

		it('updates Combobox.Label linkage when root id changes', async () => {
			const { setProps } = await render(
				svelte`
        	<script lang="ts">let { id } = $props();</script>
        	<Combobox.Root {id}>
        		<Combobox.Label data-testid="label">Food</Combobox.Label>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { id: 'first' } },
			);

			await setProps({ id: 'second' });

			const trigger = screen.getByTestId('trigger');

			await waitFor(() => {
				expect(trigger).toHaveAttribute('aria-labelledby', 'second-label');
			});
			expect(trigger).toHaveAttribute('id', 'second');
			expect(screen.getByTestId('label')).toHaveAttribute('id', 'second-label');
		});

		it('Field.Description', async () => {
			await render(
				svelte`
        	<Field.Root>
        		<Combobox.Root>
        			<Combobox.Input data-testid="input" aria-describedby="external-description" />
        			<Combobox.Portal>
        				<Combobox.Positioner />
        			</Combobox.Portal>
        		</Combobox.Root>
        		<Field.Description data-testid="description" />
        	</Field.Root>
        `,
			);

			expect(screen.getByTestId('input')).toHaveAttribute(
				'aria-describedby',
				`external-description ${screen.getByTestId('description').id}`,
			);
		});
	});

	describe('prop: isItemEqualToValue', () => {
		it('matches object values using the provided comparator', async () => {
			const users = [
				{ id: 1, name: 'Alice' },
				{ id: 2, name: 'Bob' },
			];

			await render(
				svelte`
        	<script lang="ts"> let { users } = $props(); </script>
        	<Combobox.Root items={users} value={{ id: 2, name: 'Bob' }} itemToStringLabel={(item) => item.name} itemToStringValue={(item) => String(item.id)} isItemEqualToValue={(item, value) => item.id === value.id} defaultOpen>
        		<Combobox.Input data-testid="input" />
        		<span data-testid="value">
        			<Combobox.Value />
        		</span>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item.name}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { users } },
			);

			expect(screen.getByTestId('value')).toHaveTextContent('Bob');
			expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute('aria-selected', 'true');
		});

		it('properly deselects object values using the provided comparator', async () => {
			const users = [
				{ id: 1, name: 'Alice' },
				{ id: 2, name: 'Bob' },
			];

			await render(
				svelte`
        	<script lang="ts"> let { users } = $props(); </script>
        	<Combobox.Root items={users} defaultValue={[{ id: 2, name: 'Bob' }]} itemToStringLabel={(item) => item.name} itemToStringValue={(item) => String(item.id)} isItemEqualToValue={(item, value) => item.id === value.id} defaultOpen multiple>
        		<Combobox.Input data-testid="input" />
        		<span data-testid="value">
        			<Combobox.Value />
        		</span>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item.name}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { users } },
			);

			const option = screen.getByRole('option', { name: 'Bob' });

			fireEvent.click(option);

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute(
					'aria-selected',
					'false',
				);
			});
		});

		it('passes item as the first comparator argument in multiple mode', async () => {
			const users = [
				{ id: 1, name: 'Alice', source: 'item' },
				{ id: 2, name: 'Bob', source: 'item' },
			];

			await render(
				svelte`
        	<script lang="ts"> let { users } = $props(); </script>
        	<Combobox.Root items={users} defaultValue={[{ id: 2, name: 'Bob', source: 'selected' }]} itemToStringLabel={(item) => item.name} itemToStringValue={(item) => String(item.id)} isItemEqualToValue={(item, value) =>
            item.id === value.id && item.source === 'item' && value.source === 'selected'} defaultOpen multiple>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item.name}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { users } },
			);

			const option = screen.getByRole('option', { name: 'Bob' });
			expect(option).toHaveAttribute('aria-selected', 'true');

			fireEvent.click(option);

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'Bob' })).toHaveAttribute(
					'aria-selected',
					'false',
				);
			});
		});

		it('does not call comparator with null when clearing the value', async () => {
			const users = [
				{ id: 1, name: 'Alice' },
				{ id: 2, name: 'Bob' },
			];

			const compare = vi.fn((item: any, value: any) => {
				if (value == null) {
					throw new Error('Compared against null');
				}
				return item.id === value.id;
			});

			const hiddenInputRef = { current: null as HTMLInputElement | null };

			const { user } = await render(
				svelte`
        	<script lang="ts"> let { users, compare, hiddenInputRef } = $props(); </script>
        	<Combobox.Root items={users} defaultValue={users[0]} itemToStringLabel={(item) => item.name} itemToStringValue={(item) => String(item.id)} isItemEqualToValue={compare} inputRef={hiddenInputRef}>
        		<Combobox.Trigger>
        			<Combobox.Value data-testid="value" />
        		</Combobox.Trigger>
        		<Combobox.Clear data-testid="clear" keepMounted />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item)}
        							<Combobox.Item value={item}>
        								{item.name}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { users, compare, hiddenInputRef } },
			);

			const clear = await screen.findByTestId('clear');
			await user.click(clear);

			await waitFor(() => {
				expect(hiddenInputRef.current?.value ?? '').toBe('');
			});

			expect(compare.mock.calls.length).toBeGreaterThan(0);
			compare.mock.calls.forEach((call) => {
				expect(call[1]).not.toBe(null);
			});
		});

		it('does not call comparator with undefined when items load asynchronously after opening', async () => {
			interface Country {
				code: string;
				label: string;
			}

			const loadedItems: Country[] = [
				{ code: 'ca', label: 'Canada' },
				{ code: 'us', label: 'United States' },
			];

			const compare = vi.fn((item: Country, value: Country) => {
				if (item == null || value == null) {
					throw new Error('Compared against undefined');
				}
				return item.code === value.code;
			});

			const handleInputValueChange = vi.fn();
			const handleValueChange = vi.fn();

			const { user, setProps } = await render(
				svelte`
        	<script lang="ts"> let { loadedItems, handleInputValueChange, handleValueChange, compare, items } = $props(); </script>
        	<Combobox.Root {items} value={loadedItems[0]} inputValue="" onInputValueChange={handleInputValueChange} onValueChange={handleValueChange} itemToStringLabel={(item: any) => item.label} isItemEqualToValue={compare} filter={null}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: any)}
        							<Combobox.Item value={item}>
        								{item.label}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{
					props: {
						loadedItems,
						handleInputValueChange,
						handleValueChange,
						compare,
						items: undefined,
					},
				},
			);

			const input = screen.getByRole('combobox');
			await user.click(input);

			await setProps({ items: loadedItems });

			const canada = await screen.findByRole('option', { name: 'Canada' });
			fireEvent.mouseMove(canada, { pointerType: 'mouse' });
			await waitFor(() => expect(canada).toHaveAttribute('data-highlighted'));
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'United States' })).toHaveAttribute(
					'data-highlighted',
				);
			});

			expect(compare.mock.calls.length).toBeGreaterThan(0);
			compare.mock.calls.forEach((call) => {
				expect(call[0]).not.toBe(null);
				expect(call[0]).not.toBe(undefined);
				expect(call[1]).not.toBe(null);
				expect(call[1]).not.toBe(undefined);
			});
		});

		it('keeps showing items after selecting in controlled input-inside-popup async load flow', async () => {
			interface Country {
				code: string;
				label: string;
			}

			const loadedItems: Country[] = [
				{ code: 'ca', label: 'Canada' },
				{ code: 'us', label: 'United States' },
			];

			const AsyncControlledCombobox = svelte`
      	<script lang="ts">
      		let { ...props } = $props();
      		const { countries } = $derived(props);
      		let country = $state.raw<any | null>(null);
      		const setCountry = (next: any) => { country = typeof next === 'function' ? next(country) : next; };
      		let inputValue = $state.raw('');
      		const setInputValue = (next: any) => { inputValue = typeof next === 'function' ? next(inputValue) : next; };
      	</script>
      	<Combobox.Root items={countries} filter={null} value={country} inputValue={inputValue} onInputValueChange={setInputValue} isItemEqualToValue={(item, selected) => item?.code === selected?.code} onValueChange={(value) => {
              if (country?.code === value?.code) {
                setCountry(null);
              } else {
                setCountry(value);
              }
            }}>
      		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      		<Combobox.Portal>
      			<Combobox.Positioner>
      				<Combobox.Popup>
      					<Combobox.Input />
      					<Combobox.Empty data-testid="empty">No countries found.</Combobox.Empty>
      					<Combobox.List>
      						{#snippet item(item: any)}
      							<Combobox.Item value={item}>
      								{item.label}
      							</Combobox.Item>
      						{/snippet}
      					</Combobox.List>
      				</Combobox.Popup>
      			</Combobox.Positioner>
      		</Combobox.Portal>
      	</Combobox.Root>
      `;

			const { user, setProps } = await render(AsyncControlledCombobox, {
				props: { countries: undefined },
			});

			const trigger = screen.getByTestId('trigger');

			await user.click(trigger);
			await setProps({ countries: loadedItems });

			const canada = await screen.findByRole('option', { name: 'Canada' });
			fireEvent.mouseMove(canada, { pointerType: 'mouse' });
			await waitFor(() => expect(canada).toHaveAttribute('data-highlighted'));

			await user.click(canada);
			await waitFor(() => expect(screen.queryByRole('listbox')).toBe(null));

			await user.click(trigger);

			await screen.findByRole('option', { name: 'Canada' });
			expect(screen.getByRole('option', { name: 'United States' })).toBeInTheDocument();
		});
	});

	describe('prop: highlightItemOnHover', () => {
		it('highlights an item on mouse move by default', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await user.click(input);

			const banana = screen.getByRole('option', { name: 'banana' });
			fireEvent.mouseMove(banana, { pointerType: 'mouse' });

			await waitFor(() => expect(banana).toHaveAttribute('data-highlighted'));
			expect(input.getAttribute('aria-activedescendant')).toBe(banana.id);
		});

		it('does not highlight items from mouse movement when disabled', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} highlightItemOnHover={false}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await user.click(input);

			const banana = screen.getByRole('option', { name: 'banana' });
			fireEvent.mouseMove(banana, { pointerType: 'mouse' });

			await waitFor(() => expect(input).not.toHaveAttribute('aria-activedescendant'));
			expect(banana).not.toHaveAttribute('data-highlighted');
		});
	});

	describe('prop: loopFocus', () => {
		it('loops focus from last to first item with ArrowDown by default', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await act(async () => input.focus());

			// ArrowUp opens and focuses last item
			await user.keyboard('{ArrowUp}');

			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const options = screen.getAllByRole('option');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[2].id);
			});

			// Loop cycles through input
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(input).not.toHaveAttribute('aria-activedescendant');
			});

			// Then to first item
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
			});
		});

		it('loops focus from first to last item with ArrowUp by default', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await act(async () => input.focus());

			// ArrowDown opens and focuses first item
			await user.keyboard('{ArrowDown}');

			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const options = screen.getAllByRole('option');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
			});

			// Loop cycles through input
			await user.keyboard('{ArrowUp}');

			await waitFor(() => {
				expect(input).not.toHaveAttribute('aria-activedescendant');
			});

			// Then to last item
			await user.keyboard('{ArrowUp}');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[2].id);
			});
		});

		it('does not loop focus from last to first with ArrowDown when loopFocus={false}', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} loopFocus={false}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await act(async () => input.focus());

			// ArrowUp opens and focuses last item
			await user.keyboard('{ArrowUp}');

			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const options = screen.getAllByRole('option');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[2].id);
			});

			// Should stay at last item (no loop)
			await user.keyboard('{ArrowDown}');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[2].id);
			});
		});

		it('does not loop focus from first to last with ArrowUp when loopFocus={false}', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root items={['apple', 'banana', 'cherry']} loopFocus={false}>
        		<Combobox.Input data-testid="input" />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole<HTMLInputElement>('combobox');
			await act(async () => input.focus());

			// ArrowDown opens and focuses first item
			await user.keyboard('{ArrowDown}');

			await waitFor(() => expect(screen.getByRole('listbox')).not.toBe(null));

			const options = screen.getAllByRole('option');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
			});

			// Should stay at first item (no loop)
			await user.keyboard('{ArrowUp}');

			await waitFor(() => {
				expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
			});
		});
	});

	describe('coverage edge cases', () => {
		it('allows an attempted open to be canceled', async () => {
			const onOpenChange = vi.fn((_open, details: Combobox.Root.ChangeEventDetails) => {
				details.cancel();
			});
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { onOpenChange } = $props(); </script>
        	<Combobox.Root onOpenChange={onOpenChange}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
				{ props: { onOpenChange } },
			);

			await user.click(screen.getByRole('combobox'));

			expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('handles closing after a changed query is cleared', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root defaultOpen items={['apple']}>
        		<Combobox.Input />
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.List>
        						{#snippet item(item: string)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.List>
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByRole('combobox');
			await user.type(input, 'a');
			await user.clear(input);
			await user.keyboard('{Escape}');

			expect(screen.queryByRole('listbox')).toBe(null);
		});

		it('clears a multiple inline query on close', async () => {
			const { user } = await render(
				svelte`
        	<Combobox.Root multiple inline open items={['apple']}>
        		<Combobox.Input data-testid="inline-input" />
        		<Combobox.Trigger>Toggle</Combobox.Trigger>
        		<Combobox.List>
        			{#snippet item(item: string)}
        				<Combobox.Item value={item}>
        					{item}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
			);

			const input = screen.getByTestId('inline-input');
			await user.type(input, 'a');
			fireEvent.click(screen.getByText('Toggle'));

			expect(input).toHaveValue('');
		});

		it('normalizes a controlled null value when selecting in multiple mode', async () => {
			const onValueChange = vi.fn();
			await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root multiple value={null as never} defaultOpen onValueChange={onValueChange}>
        		<Combobox.Input />
        		<Combobox.List>
        			<Combobox.Item value="apple">apple</Combobox.Item>
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);

			fireEvent.click(screen.getByRole('option', { name: 'apple' }));

			expect(onValueChange).toHaveBeenCalledWith(['apple'], expect.anything());
		});

		it('normalizes a controlled null value while closed in multiple mode', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { SelectedIndexProbe } = $props(); </script>
        	<Combobox.Root multiple value={null as never} items={['apple']}>
        		<Combobox.Input />
        		<SelectedIndexProbe />
        	</Combobox.Root>
        `,
				{ props: { SelectedIndexProbe } },
			);

			expect(screen.getByTestId('selected-index')).toHaveTextContent('null');
		});

		it('does not seed an initial highlight for an unmatched inline value', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { SelectedIndexProbe } = $props(); </script>
        	<Combobox.Root inline open defaultValue="missing" items={['apple']}>
        		<Combobox.Input />
        		<SelectedIndexProbe />
        		<Combobox.List>
        			{#snippet item(item: string)}
        				<Combobox.Item value={item}>
        					{item}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { SelectedIndexProbe } },
			);

			expect(screen.getByTestId('selected-index')).toHaveTextContent('null');
		});

		it('seeds the initial highlight for a matched inline value', async () => {
			await render(
				svelte`
        	<script lang="ts"> let { SelectedIndexProbe } = $props(); </script>
        	<Combobox.Root inline open defaultValue="apple" items={['apple']}>
        		<Combobox.Input />
        		<SelectedIndexProbe />
        		<Combobox.List>
        			{#snippet item(item: string)}
        				<Combobox.Item value={item}>
        					{item}
        				</Combobox.Item>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { SelectedIndexProbe } },
			);

			expect(screen.getByTestId('selected-index')).toHaveTextContent('0');
		});

		it('restores the first highlight after an always-highlighted query becomes empty', async () => {
			const { user } = await render(
				svelte`
        	<Autocomplete.Root defaultOpen autoHighlight="always" items={['apple']}>
        		<Autocomplete.Input />
        		<Autocomplete.List>
        			{#snippet item(item: string)}
        				<Autocomplete.Item value={item}>
        					{item}
        				</Autocomplete.Item>
        			{/snippet}
        		</Autocomplete.List>
        	</Autocomplete.Root>
        `,
			);

			const input = screen.getByRole('combobox');
			await user.type(input, 'z');
			expect(screen.queryByRole('option')).toBe(null);

			await user.clear(input);

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'apple' })).toHaveAttribute('data-highlighted');
			});
		});

		it('omits groups with no matching items', async () => {
			const items = [
				{ value: 'fruit', items: ['apple'] },
				{ value: 'vegetables', items: ['broccoli'] },
			];
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { items } = $props(); </script>
        	<Combobox.Root defaultOpen items={items}>
        		<Combobox.Input />
        		<Combobox.List>
        			{#snippet item(group)}
        				<Combobox.Group items={group.items}>
        					<Combobox.GroupLabel>
        						{group.value}
        					</Combobox.GroupLabel>
        					<Combobox.Collection>
        						{#snippet children(item)}
        							<Combobox.Item value={item}>
        								{item}
        							</Combobox.Item>
        						{/snippet}
        					</Combobox.Collection>
        				</Combobox.Group>
        			{/snippet}
        		</Combobox.List>
        	</Combobox.Root>
        `,
				{ props: { items } },
			);

			await user.type(screen.getByRole('combobox'), 'app');

			expect(screen.getByText('fruit')).not.toBe(null);
			expect(screen.queryByText('vegetables')).toBe(null);
		});

		it('exposes an unmount action that is ignored while open', async () => {
			const actionsRef = { current: null as Combobox.Root.Actions | null };
			const onOpenChangeComplete = vi.fn();
			await render(
				svelte`
        	<script lang="ts"> let { actionsRef, onOpenChangeComplete } = $props(); </script>
        	<Combobox.Root defaultOpen actionsRef={actionsRef} onOpenChangeComplete={onOpenChangeComplete}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { actionsRef, onOpenChangeComplete } },
			);

			act(() => actionsRef.current?.unmount());

			expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);
			expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
		});

		it('moves focus from the hidden control to an external input', async () => {
			await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Input data-testid="visible-input" />
        	</Combobox.Root>
        `,
			);
			const visibleInput = screen.getByTestId('visible-input');
			const hiddenInput = getHiddenControl();

			fireEvent.focus(hiddenInput);

			expect(visibleInput).toHaveFocus();
		});

		it('falls back to the trigger when the hidden control is focused', async () => {
			await render(
				svelte`
        	<Combobox.Root>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        	</Combobox.Root>
        `,
			);
			const hiddenInput = getHiddenControl();

			fireEvent.focus(hiddenInput);

			expect(screen.getByTestId('trigger')).toHaveFocus();
		});

		it('falls back to the trigger after an external input unmounts', async () => {
			const Test = svelte`
      	<script lang="ts">
      		let { showInput } = $props();
      	</script>
      	<Combobox.Root>
      		{#if showInput}
      			<Combobox.Input />
      		{:else}
      			<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
      		{/if}
      	</Combobox.Root>
      `;

			const { setProps } = await render(Test, { props: { showInput: true } });
			await setProps({ showInput: false });

			fireEvent.focus(getHiddenControl());

			expect(screen.getByTestId('trigger')).toHaveFocus();
		});

		it('moves hidden-control focus to the trigger when the input is inside the popup', async () => {
			await render(
				svelte`
        	<Combobox.Root defaultOpen>
        		<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
        		<Combobox.Portal>
        			<Combobox.Positioner>
        				<Combobox.Popup>
        					<Combobox.Input />
        				</Combobox.Popup>
        			</Combobox.Positioner>
        		</Combobox.Portal>
        	</Combobox.Root>
        `,
			);

			fireEvent.focus(getHiddenControl());

			expect(screen.getByTestId('trigger')).toHaveFocus();
		});

		it('safely handles hidden-control focus without a visible control', async () => {
			await render(svelte`
      	<Combobox.Root />
      `);
			const hiddenInput = getHiddenControl();

			fireEvent.focus(hiddenInput);

			expect(document.body).toHaveFocus();
		});

		it('ignores scalar browser autofill in multiple mode', async () => {
			const onValueChange = vi.fn();
			await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root multiple items={['apple']} onValueChange={onValueChange}>
        		<Combobox.Input data-testid="visible-input" />
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);
			const hiddenInput = getHiddenControl();

			fireEvent.input(hiddenInput, { target: { value: 'apple' } });
			await flushMicrotasks();

			expect(onValueChange).not.toHaveBeenCalled();
		});

		it('ignores unmatched browser autofill in single mode', async () => {
			const onValueChange = vi.fn();
			await render(
				svelte`
        	<script lang="ts"> let { onValueChange } = $props(); </script>
        	<Combobox.Root name="fruit" items={['apple']} onValueChange={onValueChange}>
        		<Combobox.Input />
        	</Combobox.Root>
        `,
				{ props: { onValueChange } },
			);
			const hiddenInput = screen
				.getAllByDisplayValue('')
				.find((element) => element.getAttribute('name') === 'fruit')!;

			fireEvent.input(hiddenInput, { target: { value: 'orange' } });
			await flushMicrotasks();

			expect(onValueChange).not.toHaveBeenCalled();
		});

		it('does not request form submission when no form owns the autocomplete', async () => {
			await render(
				svelte`
        	<Autocomplete.Root defaultOpen submitOnItemClick>
        		<Autocomplete.Input />
        		<Autocomplete.Portal>
        			<Autocomplete.Positioner>
        				<Autocomplete.Popup>
        					<Autocomplete.List>
        						<Autocomplete.Item value="apple">apple</Autocomplete.Item>
        					</Autocomplete.List>
        				</Autocomplete.Popup>
        			</Autocomplete.Positioner>
        		</Autocomplete.Portal>
        	</Autocomplete.Root>
        `,
			);

			fireEvent.click(screen.getByRole('option', { name: 'apple' }));
			expect(screen.getByRole('combobox')).toHaveValue('apple');
		});

		it('does not request form submission when requestSubmit is unavailable', async () => {
			await render(
				svelte`
        	<form aria-label="search">
        		<Autocomplete.Root defaultOpen submitOnItemClick>
        			<Autocomplete.Input />
        			<Autocomplete.Portal>
        				<Autocomplete.Positioner>
        					<Autocomplete.Popup>
        						<Autocomplete.List>
        							<Autocomplete.Item value="apple">apple</Autocomplete.Item>
        						</Autocomplete.List>
        					</Autocomplete.Popup>
        				</Autocomplete.Positioner>
        			</Autocomplete.Portal>
        		</Autocomplete.Root>
        	</form>
        `,
			);
			const form = screen.getByRole('form', { name: 'search' });
			Object.defineProperty(form, 'requestSubmit', { configurable: true, value: undefined });

			fireEvent.click(screen.getByRole('option', { name: 'apple' }));
			expect(screen.getByRole('combobox')).toHaveValue('apple');
		});

		it('validates the autocomplete input when focus leaves its popup', async () => {
			const validate = vi.fn();
			const { user } = await render(
				svelte`
        	<script lang="ts"> let { validate } = $props(); </script>
        	<Field.Root validationMode="onBlur" validate={validate}>
        		<Autocomplete.Root defaultOpen defaultValue="query">
        			<Autocomplete.Trigger>Open</Autocomplete.Trigger>
        			<Autocomplete.Portal>
        				<Autocomplete.Positioner>
        					<Autocomplete.Popup>
        						<Autocomplete.Input />
        					</Autocomplete.Popup>
        				</Autocomplete.Positioner>
        			</Autocomplete.Portal>
        		</Autocomplete.Root>
        	</Field.Root>
        `,
				{ props: { validate } },
			);

			await user.click(document.body);

			await waitFor(() => {
				expect(validate).toHaveBeenCalledWith('query', expect.anything());
			});
		});
	});

	describe('within Composite', () => {
		it('should navigate between combobox and composite items', async () => {
			const { user } = await render(
				svelte`
        	<script lang="ts"> import CompositeRoot from '../../../src/base/react/internals/composite/root/CompositeRoot.svelte'; import CompositeItem from '../../../src/base/react/internals/composite/item/CompositeItem.svelte'; </script>
        	<CompositeRoot orientation="horizontal">
        		<CompositeItem tag="button">Item 1</CompositeItem>
        		<CompositeItem tag="button">Item 2</CompositeItem>
        		<Combobox.Root>
        			<Combobox.Input>
        				{#snippet render(props)}<CompositeItem tag="input" props={[props]} />{/snippet}
        			</Combobox.Input>
        		</Combobox.Root>
        	</CompositeRoot>
        `,
			);

			const input = screen.getByRole('combobox');
			await user.click(input);

			await user.keyboard('{ArrowLeft}');
			const button2 = screen.getByRole('button', { name: 'Item 2' });
			expect(button2).toHaveFocus();

			await user.keyboard('{ArrowRight}');
			expect(input).toHaveFocus();
		});
	});
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped tests in
// "server-side rendering" call it.
function renderToString(_component: unknown, _options?: unknown): { container: HTMLElement } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
