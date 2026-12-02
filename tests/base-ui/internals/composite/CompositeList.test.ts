// Ported from mui/base-ui packages/react/src/internals/composite/list/CompositeList.test.tsx @ v1.9.0
//
// Not ported (React-only):
// - 'Suspense integration' > 'does not publish an empty registry when an outer boundary repeatedly
//   suspends': Svelte has no Suspense boundary that tears down and replays a committed subtree.
// The `strict` render option has no Svelte counterpart; tests that set it run once, as in production.
import { expect, vi, describe, it } from 'vitest';
import { act, createRenderer, screen, svelte, waitFor } from '../../../utils/index.js';

describe('<CompositeList />', () => {
	const { render } = createRenderer();

	describe('prop: elementsRef', () => {
		const Item = svelte`
			<script lang="ts">
				import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
				import { setRef } from '../../../../src/internal/refs.js';
				let { label, index }: { label?: string; index?: number } = $props();
				const item = useCompositeListItem(() => ({ index }));
			</script>
			<div
				{@attach (node) => setRef(item.ref, node)}
				data-testid={label}
				data-index={label ? item.index : undefined}
			>{label ?? ''}</div>
		`;

		it('cleans up refs on unmount', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const labelsRef = {
				current: [] as Array<string | null>,
			};
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef, labelsRef } = $props();
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					<Item />
					<Item />
					<Item />
				</CompositeList>
			`;
			const { unmount } = await render(App, { props: { Item, elementsRef, labelsRef } });

			expect(elementsRef.current).toHaveLength(3);
			expect(labelsRef.current).toHaveLength(3);

			unmount();
			expect(elementsRef.current).toHaveLength(0);
			expect(labelsRef.current).toHaveLength(0);
		});

		it('keeps refs populated for items whose guessed index is already correct', async () => {
			const GuessedItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let { label }: { label: string } = $props();
					const item = useCompositeListItem(() => ({ guess: true, label }));
				</script>
				<div {@attach (node) => setRef(item.ref, node)} data-testid={label}>{label}</div>
			`;

			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const labelsRef = {
				current: [] as Array<string | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { GuessedItem, elementsRef, labelsRef } = $props();
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					<GuessedItem label="a" />
					<GuessedItem label="b" />
					<GuessedItem label="c" />
				</CompositeList>
			`;
			await render(App, { props: { GuessedItem, elementsRef, labelsRef } });

			// A React 18 Strict Mode effect replay empties the arrays without reattaching refs
			// when every guessed index is already correct. The list must repopulate them itself.
			await waitFor(() => {
				expect(elementsRef.current[0]).toBe(screen.getByTestId('a'));
			});
			expect(elementsRef.current[1]).toBe(screen.getByTestId('b'));
			expect(elementsRef.current[2]).toBe(screen.getByTestId('c'));
			expect(labelsRef.current).toEqual(['a', 'b', 'c']);
		});

		it('only publishes maps that are aligned with the element registry', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const snapshots: Array<{
				elements: Array<HTMLElement | null>;
				mapElements: Element[];
			}> = [];

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef, onMapChange, items } = $props();
				</script>
				<CompositeList {elementsRef} {onMapChange}>
					{#each items as item (item)}
						<Item label={item} />
					{/each}
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: {
					Item,
					elementsRef,
					items: ['a', 'b', 'c'],
					onMapChange: (map: Map<Element, unknown>) => {
						snapshots.push({
							elements: [...elementsRef.current],
							mapElements: Array.from(map.keys()),
						});
					},
				},
			});

			expect(snapshots).toHaveLength(1);

			await setProps({ items: ['a', 'b', 'c', 'd'] });

			expect(snapshots).toHaveLength(2);
			snapshots.forEach((snapshot) => {
				expect(snapshot.elements).toEqual(snapshot.mapElements);
			});
		});

		it('registers explicitly indexed items in their index-addressed slots', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const onMapChange = vi.fn();

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef, onMapChange } = $props();
				</script>
				<CompositeList {elementsRef} {onMapChange}>
					<Item label="two" index={2} />
					<Item label="zero" index={0} />
					<Item label="one" index={1} />
				</CompositeList>
			`;
			await render(App, { props: { Item, elementsRef, onMapChange } });

			const map = onMapChange.mock.lastCall?.[0] as Map<Element, { index: number }>;
			expect(Array.from(map.values(), (metadata) => metadata.index)).toEqual([0, 1, 2]);
			expect(elementsRef.current).toEqual([
				screen.getByTestId('zero'),
				screen.getByTestId('one'),
				screen.getByTestId('two'),
			]);
		});

		it('reserves explicit slots when assigning automatic indexes', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<Item label="automatic one" />
					<Item label="explicit zero" index={0} />
					<Item label="automatic two" />
				</CompositeList>
			`;
			await render(App, { props: { Item, elementsRef } });

			expect(elementsRef.current).toEqual([
				screen.getByTestId('explicit zero'),
				screen.getByTestId('automatic one'),
				screen.getByTestId('automatic two'),
			]);
			expect(screen.getByTestId('automatic one')).toHaveAttribute('data-index', '1');
			expect(screen.getByTestId('automatic two')).toHaveAttribute('data-index', '2');
		});

		it('does not consume an index guess for an explicitly indexed item', async () => {
			const baselineElementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const GuessedItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let { label, index }: { label: string; index?: number } = $props();
					const item = useCompositeListItem(() => ({ guess: true, index }));
					const initialIndex = item.index;
				</script>
				<div {@attach (node) => setRef(item.ref, node)} data-testid={label} data-initial-index={initialIndex}></div>
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { GuessedItem, baselineElementsRef, elementsRef } = $props();
				</script>
				<CompositeList elementsRef={baselineElementsRef}>
					<GuessedItem label="baseline automatic" />
				</CompositeList>
				<CompositeList {elementsRef}>
					<GuessedItem label="explicit" index={1} />
					<GuessedItem label="automatic" />
				</CompositeList>
			`;
			await render(App, { props: { GuessedItem, baselineElementsRef, elementsRef } });

			// React 18 Strict Mode consumes a guess during its discarded render. Compare against
			// the same runtime's baseline to isolate whether the explicit item consumed another.
			expect(screen.getByTestId('automatic').dataset.initialIndex).toBe(
				screen.getByTestId('baseline automatic').dataset.initialIndex,
			);
			expect(elementsRef.current[0]).toBe(screen.getByTestId('automatic'));
			expect(elementsRef.current[1]).toBe(screen.getByTestId('explicit'));
		});

		it('syncs replacement refs without publishing an unchanged map', async () => {
			const firstElementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const secondElementsRef = {
				current: [null, null] as Array<HTMLElement | null>,
			};
			const firstLabelsRef = {
				current: [] as Array<string | null>,
			};
			const secondLabelsRef = {
				current: [null, null] as Array<string | null>,
			};
			const onMapChange = vi.fn();

			const UnstableRefItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					const internalRef = { current: null as HTMLElement | null };
					const item = useCompositeListItem(() => ({ label: 'item' }));
				</script>
				<div
					{@attach (node) => setRef(internalRef, node)}
					{@attach (node) => setRef(item.ref, node)}
					data-testid="item"
				></div>
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { UnstableRefItem, refs, onMapChange } = $props();
					let useSecondRef = $state(false);
				</script>
				<CompositeList
					elementsRef={useSecondRef ? refs.secondElementsRef : refs.firstElementsRef}
					labelsRef={useSecondRef ? refs.secondLabelsRef : refs.firstLabelsRef}
					{onMapChange}
				>
					<button type="button" onclick={() => (useSecondRef = true)}>Replace ref</button>
					<UnstableRefItem />
				</CompositeList>
			`;

			const { user } = await render(App, {
				props: {
					UnstableRefItem,
					onMapChange,
					refs: { firstElementsRef, secondElementsRef, firstLabelsRef, secondLabelsRef },
				},
			});
			const item = screen.getByTestId('item');
			expect(firstElementsRef.current).toEqual([item]);
			expect(firstLabelsRef.current).toEqual(['item']);
			onMapChange.mockClear();

			await user.click(screen.getByRole('button', { name: 'Replace ref' }));

			expect(firstElementsRef.current).toEqual([]);
			expect(firstLabelsRef.current).toEqual([]);
			expect(secondElementsRef.current).toEqual([item]);
			expect(secondLabelsRef.current).toEqual(['item']);
			expect(onMapChange).not.toHaveBeenCalled();
		});

		it('registers a replacement render target', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const SwitchingItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let useButton = $state(false);
					const item = useCompositeListItem();
				</script>
				<button type="button" onclick={() => (useButton = true)}>Replace target</button>
				{#if useButton}
					<button {@attach (node) => setRef(item.ref, node)} data-testid="item" type="button">item</button>
				{:else}
					<div {@attach (node) => setRef(item.ref, node)} data-testid="item">item</div>
				{/if}
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { SwitchingItem, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<SwitchingItem />
				</CompositeList>
			`;

			const { user } = await render(App, { props: { SwitchingItem, elementsRef } });
			const initialItem = screen.getByTestId('item');

			await user.click(screen.getByRole('button', { name: 'Replace target' }));

			const replacementItem = screen.getByTestId('item');
			expect(replacementItem).not.toBe(initialItem);
			expect(initialItem.isConnected).toBe(false);
			expect(elementsRef.current).toEqual([replacementItem]);
		});

		it('does not register negative explicit indexes', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<Item label="item" index={-1} />
				</CompositeList>
			`;
			await render(App, { props: { Item, elementsRef } });

			expect(elementsRef.current).toHaveLength(0);
			expect(Object.hasOwn(elementsRef.current, '-1')).toBe(false);
		});

		it('updates refs when an item mounts from a nested state update', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const DeepSection = svelte`
				<script lang="ts">
					let { Item } = $props();
					let showItem = $state(false);
				</script>
				<button type="button" onclick={() => (showItem = true)}>Add item</button>
				{#if showItem}<Item label="nested" />{/if}
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, DeepSection, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<Item label="first" />
					<DeepSection {Item} />
					<Item label="last" />
				</CompositeList>
			`;

			const { user } = await render(App, { props: { Item, DeepSection, elementsRef } });

			await user.click(screen.getByRole('button', { name: 'Add item' }));

			expect(elementsRef.current).toEqual([
				screen.getByTestId('first'),
				screen.getByTestId('nested'),
				screen.getByTestId('last'),
			]);
		});

		it('updates refs when an item unmounts from a nested state update', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const onMapChange = vi.fn();

			const DeepSection = svelte`
				<script lang="ts">
					let { Item } = $props();
					let showItem = $state(true);
				</script>
				<button type="button" onclick={() => (showItem = false)}>Remove item</button>
				{#if showItem}<Item label="nested" />{/if}
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, DeepSection, elementsRef, onMapChange } = $props();
				</script>
				<CompositeList {elementsRef} {onMapChange}>
					<Item label="first" />
					<DeepSection {Item} />
					<Item label="last" />
				</CompositeList>
			`;

			const { user } = await render(App, {
				props: { Item, DeepSection, elementsRef, onMapChange },
			});

			expect(elementsRef.current).toHaveLength(3);

			await user.click(screen.getByRole('button', { name: 'Remove item' }));

			expect(elementsRef.current).toEqual([
				screen.getByTestId('first'),
				screen.getByTestId('last'),
			]);
			const map = onMapChange.mock.lastCall?.[0] as Map<Element, unknown>;
			expect(Array.from(map.keys())).toEqual([
				screen.getByTestId('first'),
				screen.getByTestId('last'),
			]);
			expect(screen.getByTestId('last')).toHaveAttribute('data-index', '1');
		});

		it('keeps syncing refs after replacing items under Strict Mode', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const hide = { item: () => {} };

			const HideableItem = svelte`
				<script lang="ts">
					let { Item, label, hide } = $props();
					let hidden = $state(false);
					// svelte-ignore state_referenced_locally
					hide.item = () => {
						hidden = true;
					};
				</script>
				{#if !hidden}<Item {label} />{/if}
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, HideableItem, elementsRef, hide } = $props();
					let labels = $state(['a', 'b']);
				</script>
				<button type="button" onclick={() => (labels = ['c', 'd'])}>Replace</button>
				<CompositeList {elementsRef}>
					{#each labels as label (label)}
						<HideableItem {Item} {label} {hide} />
					{/each}
				</CompositeList>
			`;

			// The list re-renders while new items mount.
			const { user } = await render(App, { props: { Item, HideableItem, elementsRef, hide } });

			await user.click(screen.getByRole('button', { name: 'Replace' }));

			expect(elementsRef.current).toEqual([screen.getByTestId('c'), screen.getByTestId('d')]);

			// The item hides itself without re-rendering the list.
			await act(async () => {
				hide.item();
			});

			expect(elementsRef.current).toEqual([screen.getByTestId('c')]);
		});

		it('assigns correct guessed indexes during the first render', async () => {
			const renderCounts: Record<string, number> = { a: 0, b: 0, c: 0 };
			const initialIndexes: Record<string, number> = {};

			// A render here is an evaluation of the item's markup that reads its index.
			function onRender(label: string, index: number) {
				renderCounts[label]! += 1;
				if (!(label in initialIndexes)) {
					initialIndexes[label] = index;
				}
				return index;
			}

			const GuessedItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let { label, onRender } = $props();
					const item = useCompositeListItem(() => ({ guess: true }));
				</script>
				<div {@attach (node) => setRef(item.ref, node)} data-testid={label} data-index={onRender(label, item.index)}></div>
			`;

			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { GuessedItem, elementsRef, onRender } = $props();
				</script>
				<CompositeList {elementsRef}>
					<GuessedItem label="a" {onRender} />
					<GuessedItem label="b" {onRender} />
					<GuessedItem label="c" {onRender} />
				</CompositeList>
			`;

			await render(App, { props: { GuessedItem, elementsRef, onRender } });

			expect(initialIndexes).toEqual({ a: 0, b: 1, c: 2 });
			expect(renderCounts).toEqual({ a: 1, b: 1, c: 1 });
			expect(elementsRef.current).toEqual([
				screen.getByTestId('a'),
				screen.getByTestId('b'),
				screen.getByTestId('c'),
			]);
		});

		it('re-registers an item when its explicit index changes or is removed', async () => {
			const refCalls: Array<HTMLElement | null> = [];
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const TrackedItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let { index, refCalls }: { index?: number; refCalls: Array<HTMLElement | null> } = $props();
					const item = useCompositeListItem(() => ({ guess: true, index }));
					function trackingRef(node: HTMLElement | null) {
						refCalls.push(node);
						item.ref(node);
					}
				</script>
				<div {@attach (node) => setRef(trackingRef, node)} data-testid="tracked" data-index={item.index}></div>
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { TrackedItem, elementsRef, refCalls, index } = $props();
				</script>
				<CompositeList {elementsRef}>
					<TrackedItem {index} {refCalls} />
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: { TrackedItem, elementsRef, refCalls, index: 0 as number | undefined },
			});
			const tracked = screen.getByTestId('tracked');
			expect(refCalls).toEqual([tracked]);
			expect(elementsRef.current[0]).toBe(tracked);

			// Moving a controlled item re-registers it at the new slot. The ref identity depends on
			// the registration data, so the element's refs cycle once: registration ownership for a
			// shared node is decided by ref attachment order, which an effect-based republish would
			// escape.
			await setProps({ index: 2 });

			expect(refCalls).toEqual([tracked, null, tracked]);
			expect(screen.getByTestId('tracked')).toHaveAttribute('data-index', '2');
			expect(Object.hasOwn(elementsRef.current, 0)).toBe(false);
			expect(elementsRef.current[2]).toBe(tracked);

			await setProps({ index: undefined });

			await waitFor(() => {
				expect(screen.getByTestId('tracked')).toHaveAttribute('data-index', '0');
			});
			expect(refCalls).toEqual([tracked, null, tracked, null, tracked]);
			expect(elementsRef.current).toEqual([tracked]);
		});

		it('resolves an automatic index when the equivalent explicit index is removed', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef, index } = $props();
				</script>
				<CompositeList {elementsRef}>
					<Item label="indexed" {index} />
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: { Item, elementsRef, index: 0 as number | undefined },
			});
			await setProps({ index: undefined });

			await waitFor(() => {
				expect(screen.getByTestId('indexed')).toHaveAttribute('data-index', '0');
			});
		});

		it('does not detach item refs when an index shifts', async () => {
			const refCalls: Array<HTMLElement | null> = [];

			const TrackedItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let { refCalls }: { refCalls: Array<HTMLElement | null> } = $props();
					const item = useCompositeListItem();
					function trackingRef(node: HTMLElement | null) {
						refCalls.push(node);
						item.ref(node);
					}
				</script>
				<div {@attach (node) => setRef(trackingRef, node)} data-testid="tracked" data-index={item.index}></div>
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, TrackedItem, refCalls, items } = $props();
					const elementsRef = { current: [] };
				</script>
				<CompositeList {elementsRef}>
					{#each items as item (item)}
						{#if item === 'tracked'}
							<TrackedItem {refCalls} />
						{:else}
							<Item label={item} />
						{/if}
					{/each}
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: { Item, TrackedItem, refCalls, items: ['tracked'] },
			});
			const tracked = screen.getByTestId('tracked');
			expect(refCalls).toEqual([tracked]);

			await setProps({ items: ['before', 'tracked'] });
			await waitFor(() => {
				expect(screen.getByTestId('tracked')).toHaveAttribute('data-index', '1');
			});
			expect(refCalls).toEqual([tracked]);
		});

		it('excludes items detached outside React from the registry', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const onMapChange = vi.fn();

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef, onMapChange, extra } = $props();
				</script>
				<CompositeList {elementsRef} {onMapChange}>
					<div>
						<Item label="a" />
						<Item label="b" />
						<Item label="c" />
					</div>
					{#if extra}<Item label="d" />{/if}
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: { Item, elementsRef, onMapChange, extra: false },
			});

			// Detaching a registered item outside Svelte never runs its ref cleanup, so it
			// stays registered while disconnected. `compareDocumentPosition` is meaningless
			// for it, and leaving it in would scramble the order of every other item.
			const detached = screen.getByTestId('b');
			detached.remove();

			await setProps({ extra: true });

			expect(elementsRef.current).toEqual([
				screen.getByTestId('a'),
				screen.getByTestId('c'),
				screen.getByTestId('d'),
			]);
			const map = onMapChange.mock.lastCall?.[0] as Map<Element, unknown>;
			expect(Array.from(map.keys())).toEqual([
				screen.getByTestId('a'),
				screen.getByTestId('c'),
				screen.getByTestId('d'),
			]);
		});

		it('skips detached items while verifying order after a move', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item } = $props();
					const elementsRef = { current: [] };
				</script>
				<CompositeList {elementsRef}>
					<div data-testid="list">
						<Item label="a" />
						<Item label="b" />
						<Item label="c" />
					</div>
				</CompositeList>
			`;

			await render(App, { props: { Item } });

			const list = screen.getByTestId('list');
			const a = screen.getByTestId('a');
			const c = screen.getByTestId('c');

			// One batch that both detaches a registered item and moves another. The move makes the
			// observer verify order, and the verification walks the detached item, which no longer
			// has a meaningful document position.
			screen.getByTestId('b').remove();
			list.insertBefore(c, a);

			await waitFor(() => {
				expect(screen.getByTestId('c')).toHaveAttribute('data-index', '0');
			});
			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
		});

		it('updates the registry when a mounted item stops rendering an element', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const VanishingItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					// Starts with no element at all, so the item registers nothing until it renders one.
					let hidden = $state(true);
					const item = useCompositeListItem(() => ({ label: hidden ? 'hidden' : 'shown' }));
				</script>
				<button type="button" onclick={() => (hidden = !hidden)}>Toggle element</button>
				{#if !hidden}
					<div {@attach (node) => setRef(item.ref, node)} data-testid="vanishing" data-index={item.index}>vanishing</div>
				{/if}
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, VanishingItem, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<VanishingItem />
					<Item label="tail" />
				</CompositeList>
			`;

			const { user } = await render(App, { props: { Item, VanishingItem, elementsRef } });

			expect(elementsRef.current).toEqual([screen.getByTestId('tail')]);

			await user.click(screen.getByRole('button', { name: 'Toggle element' }));
			expect(elementsRef.current).toHaveLength(2);

			// The item stays mounted and subscribed while its element detaches, so the next
			// publication reaches a subscriber whose node is gone.
			await user.click(screen.getByRole('button', { name: 'Toggle element' }));

			expect(elementsRef.current).toEqual([screen.getByTestId('tail')]);
			expect(screen.getByTestId('tail')).toHaveAttribute('data-index', '0');
		});

		it('updates indexes when a leaf item moves outside React', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<div data-testid="container">
						<Item label="a" />
						<Item label="b" />
						<Item label="c" />
					</div>
				</CompositeList>
			`;

			await render(App, { props: { Item, elementsRef } });

			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');

			const container = screen.getByTestId('container');
			container.appendChild(screen.getByTestId('a'));

			await waitFor(() => {
				expect(screen.getByTestId('a')).toHaveAttribute('data-index', '2');
			});
			expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
			expect(screen.getByTestId('c')).toHaveAttribute('data-index', '1');
			expect(elementsRef.current).toEqual([
				screen.getByTestId('b'),
				screen.getByTestId('c'),
				screen.getByTestId('a'),
			]);
		});

		it('observes each shared mutation root once', async () => {
			const observe = vi.spyOn(MutationObserver.prototype, 'observe');
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, elementsRef } = $props();
				</script>
				<CompositeList {elementsRef}>
					<div data-testid="list">
						<Item label="a" />
						<Item label="b" />
						<Item label="c" />
					</div>
				</CompositeList>
			`;

			await render(App, { props: { Item, elementsRef } });

			const observedRoots = observe.mock.calls.map(([root]) => root);
			observe.mockRestore();
			expect(observedRoots).toEqual([screen.getByTestId('list')]);
		});

		it('updates indexes when keyed groups reorder', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item } = $props();
					let reordered = $state(false);
					const elementsRef = { current: [] };
					const labelsRef = { current: [] };
					const groups = $derived(reordered ? ['b', 'a'] : ['a', 'b']);
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					<button type="button" onclick={() => (reordered = true)}>Reorder</button>
					<div>
						{#each groups as group (group)}
							<section><Item label={group} /></section>
						{/each}
					</div>
				</CompositeList>
			`;

			const { user } = await render(App, { props: { Item } });

			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');
			expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');

			await user.click(screen.getByRole('button', { name: 'Reorder' }));

			await waitFor(() => {
				expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
			});
			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
		});

		it('observes reorders after the list grows from one item', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item, items } = $props();
					const elementsRef = { current: [] };
				</script>
				<CompositeList {elementsRef}>
					{#each items as item (item)}
						<Item label={item} />
					{/each}
				</CompositeList>
			`;

			const { setProps } = await render(App, { props: { Item, items: ['a'] } });
			await setProps({ items: ['a', 'b'] });
			await setProps({ items: ['b', 'a'] });

			await waitFor(() => {
				expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
			});
			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
		});

		it('updates indexes when grouped items reorder alongside unrelated mutations', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { Item } = $props();
					const elementsRef = { current: [] };
					const labelsRef = { current: [] };
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					<div data-testid="list">
						<section data-testid="group-a"><Item label="a" /></section>
						<section data-testid="group-b"><Item label="b" /></section>
					</div>
				</CompositeList>
			`;

			await render(App, { props: { Item } });

			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '0');
			expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');

			const list = screen.getByTestId('list');
			const groupA = screen.getByTestId('group-a');
			const groupB = screen.getByTestId('group-b');
			const badge = list.ownerDocument.createElement('span');
			badge.setAttribute('data-testid', 'badge');

			list.insertBefore(groupB, groupA);
			list.appendChild(badge);

			await waitFor(() => {
				expect(screen.getByTestId('b')).toHaveAttribute('data-index', '0');
			});
			expect(screen.getByTestId('a')).toHaveAttribute('data-index', '1');
			expect(screen.getByTestId('badge')).toBeInTheDocument();
		});

		it('ignores mutations for unrelated leaf nodes', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					import { screen } from '../../../utils/index.js';
					let { Item, onMapChange } = $props();
					const elementsRef = { current: [] };
					const labelsRef = { current: [] };
				</script>
				<CompositeList {elementsRef} {labelsRef} {onMapChange}>
					<button type="button" onclick={() => screen.getByTestId('badge').remove()}>Remove badge</button>
					<div data-testid="list">
						<Item label="a" />
						<span data-testid="badge"></span>
						<Item label="b" />
					</div>
				</CompositeList>
			`;

			const onMapChange = vi.fn();
			const { user } = await render(App, { props: { Item, onMapChange } });

			await waitFor(() => {
				expect(screen.getByTestId('b')).toHaveAttribute('data-index', '1');
			});
			onMapChange.mockClear();

			await user.click(screen.getByRole('button', { name: 'Remove badge' }));

			await waitFor(() => {
				expect(screen.queryByTestId('badge')).toBe(null);
			});
			expect(onMapChange).not.toHaveBeenCalled();
		});

		it('registers items that sit across a shadow boundary', async () => {
			const host = document.createElement('div');
			document.body.appendChild(host);
			const shadowContainer = document.createElement('div');
			host.attachShadow({ mode: 'open' }).appendChild(shadowContainer);

			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					import TestPortal from '../../../utils/TestPortal.svelte';
					let { Item, elementsRef, shadowContainer } = $props();
				</script>
				<CompositeList {elementsRef}>
					<Item label="light" />
					<TestPortal container={shadowContainer}><Item label="shadow" /></TestPortal>
				</CompositeList>
			`;

			try {
				// No ancestor can `contain` both items, so the pair has no common root to observe.
				// Registration still has to hold.
				const { unmount } = await render(App, { props: { Item, elementsRef, shadowContainer } });

				const shadowItem = shadowContainer.querySelector('[data-testid="shadow"]');
				expect(shadowItem).not.toBe(null);
				expect(elementsRef.current).toHaveLength(2);
				expect(elementsRef.current).toContain(screen.getByTestId('light'));
				expect(elementsRef.current).toContain(shadowItem);

				unmount();
				expect(elementsRef.current).toHaveLength(0);
			} finally {
				host.remove();
			}
		});
	});

	describe('prop: labelsRef', () => {
		const LabelledItem = svelte`
			<script lang="ts">
				import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
				import { setRef } from '../../../../src/internal/refs.js';
				let {
					testId,
					label,
					text,
					useTextRef,
				}: { testId: string; label?: string | null; text?: string; useTextRef?: boolean } = $props();
				const textRef = { current: null as HTMLElement | null };
				const item = useCompositeListItem(() => ({
					label,
					textRef: useTextRef ? textRef : undefined,
				}));
			</script>
			<div {@attach (node) => setRef(item.ref, node)} data-testid={testId}>
				<span {@attach (node) => (useTextRef ? setRef(textRef, node) : undefined)}>{text ?? ''}</span>{useTextRef ? '-ignored' : ''}
			</div>
		`;

		it('resolves each label source', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const labelsRef = {
				current: [] as Array<string | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { LabelledItem, elementsRef, labelsRef } = $props();
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					<LabelledItem testId="explicit" label="explicit label" text="ignored" />
					<!-- An explicit null means "no label", and must not fall back to the text. -->
					<LabelledItem testId="null-label" label={null} text="not a label" />
					<LabelledItem testId="text-ref" useTextRef text="from text ref" />
					<LabelledItem testId="element-text" text="from element" />
				</CompositeList>
			`;
			await render(App, { props: { LabelledItem, elementsRef, labelsRef } });

			expect(labelsRef.current).toEqual(['explicit label', null, 'from text ref', 'from element']);
		});

		it('drops label slots for items that unmount', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const labelsRef = {
				current: [] as Array<string | null>,
			};

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { LabelledItem, elementsRef, labelsRef, items } = $props();
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					{#each items as item (item)}
						<LabelledItem testId={item} label={item} />
					{/each}
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: { LabelledItem, elementsRef, labelsRef, items: ['a', 'b', 'c'] },
			});
			expect(labelsRef.current).toEqual(['a', 'b', 'c']);

			await setProps({ items: ['a'] });
			expect(labelsRef.current).toEqual(['a']);
		});

		it('updates the label of a mounted item', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const labelsRef = {
				current: [] as Array<string | null>,
			};
			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { LabelledItem, elementsRef, labelsRef, label } = $props();
				</script>
				<CompositeList {elementsRef} {labelsRef}>
					<LabelledItem testId="item" {label} />
				</CompositeList>
			`;

			const { setProps } = await render(App, {
				props: { LabelledItem, elementsRef, labelsRef, label: 'before' },
			});
			expect(labelsRef.current).toEqual(['before']);

			await setProps({ label: 'after' });

			expect(labelsRef.current).toEqual(['after']);
		});
	});

	describe('prop: onMapChange', () => {
		it('publishes item metadata alongside the index', async () => {
			const elementsRef = {
				current: [] as Array<HTMLElement | null>,
			};
			const onMapChange = vi.fn();

			const MetadataItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					let { testId, kind }: { testId: string; kind: string } = $props();
					const metadata = $derived({ kind });
					const item = useCompositeListItem(() => ({ metadata }));
				</script>
				<div {@attach (node) => setRef(item.ref, node)} data-testid={testId}></div>
			`;

			const App = svelte`
				<script lang="ts">
					import CompositeList from '../../../../src/base/react/internals/composite/list/CompositeList.svelte';
					let { MetadataItem, elementsRef, onMapChange } = $props();
				</script>
				<CompositeList {elementsRef} {onMapChange}>
					<MetadataItem testId="first" kind="alpha" />
					<MetadataItem testId="second" kind="beta" />
				</CompositeList>
			`;
			await render(App, { props: { MetadataItem, elementsRef, onMapChange } });

			const map = onMapChange.mock.lastCall?.[0] as Map<Element, { kind: string; index: number }>;
			expect(map.get(screen.getByTestId('first'))).toEqual({ kind: 'alpha', index: 0 });
			expect(map.get(screen.getByTestId('second'))).toEqual({ kind: 'beta', index: 1 });
		});
	});

	describe('server-side rendering', () => {
		// PENDING(ssr-harness): needs a renderToString/hydrate helper.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip('hydrates a server-rendered list without a mismatch under Strict Mode', () => {
			// Base UI: render <CompositeList> with two `useCompositeListItem()` items to a string,
			// expect both `data-index` to be '-1', hydrate, then expect '0' and '1' and
			// `elementsRef.current` to hold both elements.
		});
	});

	describe('without a parent list', () => {
		it('renders an item that is not wrapped in a list', async () => {
			const OrphanItem = svelte`
				<script lang="ts">
					import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
					import { setRef } from '../../../../src/internal/refs.js';
					const item = useCompositeListItem();
				</script>
				<div {@attach (node) => setRef(item.ref, node)} data-testid="orphan" data-index={item.index}></div>
			`;

			const { unmount } = await render(OrphanItem);

			// The default context no-ops keep a stray item inert rather than throwing.
			expect(screen.getByTestId('orphan')).toBeInTheDocument();
			expect(screen.getByTestId('orphan')).toHaveAttribute('data-index', '-1');
			expect(() => unmount()).not.toThrow();
		});
	});
});
