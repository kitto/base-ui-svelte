// Ported from mui/base-ui packages/react/src/combobox/store.test.tsx @ v1.9.0
import { expect, vi, describe, beforeEach, it } from 'vitest';
import { screen } from '../../utils/index.js';
import { createRenderer, svelte } from '../../utils/index.js';
import type { ComboboxStore } from '../../../src/base/react/combobox/store.js';

/**
 * Characterization tests for how `AriaCombobox` synchronizes external values into the store.
 *
 * These pin the *current* behavior so the state/context split and the synchronization rewrite can
 * be proven not to change it. They intentionally assert mechanism (transaction shape, timing)
 * rather than user-visible output, because that is precisely what the refactor is at risk of
 * changing invisibly.
 */
describe('combobox store synchronization', () => {
	beforeEach(() => {
		globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
	});

	const { render } = createRenderer();

	/**
	 * Every rendered control carrying the form name. Queried by attribute rather than by role
	 * because the controls that can carry it span three shapes: the visible `combobox` input, the
	 * visually hidden `textbox`, and the `type="hidden"` inputs that `multiple` mode renders, which
	 * expose no role at all.
	 */
	function namedControls(name: string) {
		return Array.from(document.querySelectorAll(`[name="${name}"]`));
	}

	const StoreProbe = svelte`
  	<script lang="ts">
  		import { useComboboxRootContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
  		let { storeRef } = $props();
  		storeRef.current = useComboboxRootContext();
  	</script>

  `;

	/**
	 * `selectionMode` is always `'none'` for `Autocomplete.Root`, and rendering the input inside the
	 * positioner makes `inputInsidePopup` true. That is the configuration where the root's
	 * `inputOwnsFormValue` formula disagrees with the one `ComboboxInput` writes from its ref
	 * callback, so it is the only place the synchronization transaction is observable.
	 */
	const InlineOwnershipFixture = svelte`
  	<script lang="ts">
  		let { StoreProbe, inline, storeRef, children, withPopupInput = true } = $props();
  	</script>
  	<Autocomplete.Root items={['alpha', 'beta']} inline={inline} name="search">
  		<StoreProbe storeRef={storeRef} />
  		{@render children?.()}
  		<Autocomplete.Trigger data-testid="trigger" />
  		<Autocomplete.Portal keepMounted>
  			<Autocomplete.Positioner>
  				<Autocomplete.Popup>
  					{#if withPopupInput}
  						<Autocomplete.Input data-testid="popup-input" />
  					{/if}
  				</Autocomplete.Popup>
  			</Autocomplete.Positioner>
  		</Autocomplete.Portal>
  	</Autocomplete.Root>
  `;

	it('publishes an inline transition in a single store transaction', async () => {
		const storeRef: { current: ComboboxStore | null } = { current: null };

		// `keepMounted` is required: a closed `Combobox.Portal` renders `null`, so without it the
		// popup input never mounts, its ref callback never runs, and the test would pass vacuously.
		const { setProps } = await render(InlineOwnershipFixture, {
			props: { inline: false, storeRef: storeRef, StoreProbe },
		});

		const store = storeRef.current!;

		const snapshots: Array<{ inline: boolean; inputOwnsFormValue: boolean }> = [];
		const unsubscribe = store.subscribe((state) => {
			snapshots.push({ inline: state.inline, inputOwnsFormValue: state.inputOwnsFormValue });
		});

		try {
			await setProps({ inline: true });
		} finally {
			unsubscribe();
		}

		// Catches a forward split (inline published before ownership).
		expect(snapshots.some((snapshot) => snapshot.inline && !snapshot.inputOwnsFormValue)).toBe(
			false,
		);

		// Catches a reverse-order split (ownership published before inline), which the assertion
		// above cannot see. Both assertions are load-bearing; neither subsumes the other.
		//
		// The projections are deduplicated on purpose: this transition legitimately emits three
		// notifications, one from the synchronization effect and two more from prop-bag identity
		// churn on the same re-render. Asserting a raw notification count fails on correct code.
		const changed = snapshots.filter(
			(snapshot, index) =>
				index === 0 ||
				snapshot.inline !== snapshots[index - 1].inline ||
				snapshot.inputOwnsFormValue !== snapshots[index - 1].inputOwnsFormValue,
		);

		expect(changed).toHaveLength(1);
	});

	it('settles inputOwnsFormValue through the useStore path when inline is set', async () => {
		const storeRef: { current: ComboboxStore | null } = { current: null };
		const observed: string[] = [];

		// Svelte: React.memo kept the probe re-rendering from its own store subscription, not from the
		// parent. A pre effect that reads the store's state re-runs on that subscription alone.
		const OwnershipProbe = svelte`
    	<script lang="ts">
    		import { useComboboxRootContext } from '../../../src/base/react/combobox/root/ComboboxRootContext.js';
    		let { observed } = $props();
    		const store = useComboboxRootContext();
    		const inline = $derived(store.useState('inline'));
    		const inputOwnsFormValue = $derived(store.useState('inputOwnsFormValue'));
    		$effect.pre(() => {
    			observed.push(String(inline) + ':' + String(inputOwnsFormValue));
    		});
    	</script>
    `;

		const { setProps } = await render(
			svelte`
      	<script lang="ts"> let { storeRef, InlineOwnershipFixture, StoreProbe, OwnershipProbe, observed, inline } = $props(); </script>
      	<InlineOwnershipFixture {inline} storeRef={storeRef} {StoreProbe}>
      		<OwnershipProbe {observed} />
      	</InlineOwnershipFixture>
      `,
			{
				props: {
					storeRef,
					InlineOwnershipFixture,
					StoreProbe,
					OwnershipProbe,
					observed,
					inline: false,
				},
			},
		);

		observed.length = 0;
		await setProps({ inline: true });

		// This does NOT detect a split transaction: React batches the two listener sweeps, so
		// `useStore` re-reads only the settled snapshot either way. Transaction shape is guarded by
		// the test above, which subscribes to the store directly. What this pins is that the
		// subscription path converges on the value the root computes, not the one `ComboboxInput`
		// wrote from its ref callback.
		expect(observed[observed.length - 1]).toBe('true:true');
	});

	it('exposes real commands to a descendant ref callback on the first commit', async () => {
		// The vulnerable window is *during* commit, before ancestor layout effects run. A user
		// interaction happens after commit and cannot reach it, so the probe fires from a ref
		// callback. `Combobox.Trigger`'s ArrowDown handler reads the `setOpen` command off the store
		// at call time, so this exercises the earliest moment a part can invoke one — without naming
		// where the command is stored.
		const handleOpenChange = vi.fn();
		let dispatched = false;

		const EarliestCommandProbe = svelte`
    	<script lang="ts">
    		let { onElement } = $props();
    	</script>
    	<Autocomplete.Trigger data-testid="trigger" {@attach (node) => onElement(node)} />
    `;

		await render(
			svelte`
      	<script lang="ts"> let { handleOpenChange, EarliestCommandProbe, onElement } = $props(); </script>
      	<Autocomplete.Root items={['alpha', 'beta']} onOpenChange={handleOpenChange}>
      		<EarliestCommandProbe {onElement} />
      		<Autocomplete.Portal>
      			<Autocomplete.Positioner>
      				<Autocomplete.Popup>
      					<Autocomplete.Input />
      				</Autocomplete.Popup>
      			</Autocomplete.Positioner>
      		</Autocomplete.Portal>
      	</Autocomplete.Root>
      `,
			{
				props: {
					handleOpenChange,
					EarliestCommandProbe,
					onElement: (element: HTMLElement | null) => {
						if (element && !dispatched) {
							dispatched = true;
							element.dispatchEvent(
								new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
							);
						}
					},
				},
			},
		);

		expect(dispatched).toBe(true);
		expect(handleOpenChange).toHaveBeenCalled();
		expect(handleOpenChange.mock.calls[0][0]).toBe(true);
	});

	it('gives form value ownership to the hidden input when the input is inside the popup', async () => {
		const storeRef: { current: ComboboxStore | null } = { current: null };

		// `render` is the StrictMode renderer, so this exercises callback-ref replay and the
		// double-invoked render that re-runs the root's context assignment.
		const { setProps } = await render(InlineOwnershipFixture, {
			props: { inline: false, storeRef: storeRef, StoreProbe },
		});

		const store = storeRef.current!;

		expect(store.state.inputInsidePopup).toBe(true);
		expect(store.state.inputOwnsFormValue).toBe(false);
		// Ownership is a two-sided invariant: asserting only that the popup input lacks the name
		// would still pass if the name were dropped from both controls and the form submitted
		// nothing at all.
		expect(screen.getByTestId('popup-input')).not.toHaveAttribute('name');
		expect(namedControls('search')).toHaveLength(1);
		expect(namedControls('search')[0]).toHaveAttribute('aria-hidden', 'true');

		// Unmounting and remounting the popup input replays its ref callback, which is the other
		// writer of `inputOwnsFormValue`.
		await setProps({ withPopupInput: false });
		expect(namedControls('search')).toHaveLength(1);

		await setProps({ withPopupInput: true });
		expect(store.state.inputOwnsFormValue).toBe(false);
		expect(screen.getByTestId('popup-input')).not.toHaveAttribute('name');
		expect(namedControls('search')).toHaveLength(1);
		expect(namedControls('search')[0]).toHaveAttribute('aria-hidden', 'true');
	});

	// PENDING(ssr-harness): needs a renderToString/hydrate helper in tests/utils (server-compiled
	// components plus hydrate). Unskip when it lands.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('keeps form value ownership across hydration', async () => {
		// The complementary configuration to the test above: the input is not inside a popup, so it
		// owns the form value itself. The existing SSR suite already covers the ARIA attributes
		// (`ComboboxRoot.test.tsx`), so this asserts the ownership that survives into hydration.
		const { hydrate } = await renderToString(
			svelte`
      	<Autocomplete.Root items={['alpha', 'beta']} name="search">
      		<Autocomplete.Input data-testid="input" />
      		<Autocomplete.Portal>
      			<Autocomplete.Positioner />
      		</Autocomplete.Portal>
      	</Autocomplete.Root>
      `,
		);

		expect(screen.getByTestId('input')).toHaveAttribute('role', 'combobox');
		expect(namedControls('search')).toHaveLength(1);
		expect(namedControls('search')[0]).toBe(screen.getByTestId('input'));

		hydrate();

		expect(screen.getByTestId('input')).toHaveAttribute('role', 'combobox');
		expect(namedControls('search')).toHaveLength(1);
		expect(namedControls('search')[0]).toBe(screen.getByTestId('input'));
	});
});

// PENDING(ssr-harness): placeholder until tests/utils grows `renderToString`. The skipped hydration test calls it.
function renderToString(
	_component: unknown,
	_options?: unknown,
): { container: HTMLElement; hydrate: () => Promise<void> } {
	throw new Error('renderToString is not implemented in tests/utils yet.');
}
