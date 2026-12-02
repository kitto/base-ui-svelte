// Ported from mui/base-ui packages/react/src/internals/composite/root/CompositeRoot.test.tsx @ v1.9.0
//
// Not ported (React-only): the `strict: true` run of 'nested Composite items'. Svelte has no
// Strict Mode replay; the `strict: false` run is ported.
import { expect, vi, describe, it } from 'vitest';
import {
	act,
	createRenderer,
	fireEvent,
	flushMicrotasks,
	isJSDOM,
	screen,
	svelte,
	waitFor,
} from '../../../utils/index.js';
import { gridNavigation } from '../../../../src/base/react/internals/composite/root/gridNavigation.js';

const threeColsGrid = gridNavigation({ cols: 3 });

// `<TestGridItems />`: nine items labelled '1' to '9'.
const TestGridItems = svelte`
	<script lang="ts">
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		const gridItems = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
	</script>
	{#each gridItems as i (i)}
		<CompositeItem data-testid={i}>{i}</CompositeItem>
	{/each}
`;

// `<CompositeRoot {...rootProps}><TestGridItems /></CompositeRoot>`
const GridRoot = svelte`
	<script lang="ts">
		import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
		let { TestGridItems, ...rootProps } = $props();
	</script>
	<CompositeRoot {...rootProps}><TestGridItems /></CompositeRoot>
`;

// `<CompositeRoot {...rootProps}>` with three items '1', '2', '3'.
const ThreeItems = svelte`
	<script lang="ts">
		import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		let rootProps = $props();
	</script>
	<CompositeRoot {...rootProps}>
		<CompositeItem data-testid="1">1</CompositeItem>
		<CompositeItem data-testid="2">2</CompositeItem>
		<CompositeItem data-testid="3">3</CompositeItem>
	</CompositeRoot>
`;

// `<div dir="rtl"><DirectionProvider direction="rtl">…</DirectionProvider></div>`
const RtlGridRoot = svelte`
	<script lang="ts">
		import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
		let { TestGridItems, ...rootProps } = $props();
	</script>
	<div dir="rtl">
		<DirectionProvider direction="rtl">
			<CompositeRoot {...rootProps}><TestGridItems /></CompositeRoot>
		</DirectionProvider>
	</div>
`;

const RtlThreeItems = svelte`
	<script lang="ts">
		import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		let rootProps = $props();
	</script>
	<div dir="rtl">
		<DirectionProvider direction="rtl">
			<CompositeRoot {...rootProps}>
				<CompositeItem data-testid="1">1</CompositeItem>
				<CompositeItem data-testid="2">2</CompositeItem>
				<CompositeItem data-testid="3">3</CompositeItem>
			</CompositeRoot>
		</DirectionProvider>
	</div>
`;

describe('Composite', () => {
	const { render } = createRenderer();

	const IndexedItem = svelte`
		<script lang="ts">
			import { useCompositeListItem } from '../../../../src/base/react/internals/composite/list/useCompositeListItem.svelte.js';
			import { setRef } from '../../../../src/internal/refs.js';
			let { index, active, testId }: { index: number; active?: boolean; testId: string } = $props();
			const item = useCompositeListItem(() => ({ index }));
		</script>
		<div
			{@attach (node) => setRef(item.ref, node)}
			data-testid={testId}
			data-composite-item-active={active ? '' : undefined}
		></div>
	`;

	describe('list', () => {
		it('does not add aria-orientation when orientation is set', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
				</script>
				<CompositeRoot orientation="horizontal">
					<CompositeItem>1</CompositeItem>
					<CompositeItem>2</CompositeItem>
				</CompositeRoot>
			`;
			const { container } = await render(App);

			expect(container.firstElementChild as HTMLElement).not.toHaveAttribute('aria-orientation');
		});

		it('controlled mode', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let highlightedIndex = $state(0);
				</script>
				<CompositeRoot {highlightedIndex} onHighlightedIndexChange={(index) => (highlightedIndex = index)}>
					<CompositeItem data-testid="1">1</CompositeItem>
					<CompositeItem data-testid="2">2</CompositeItem>
					<CompositeItem data-testid="3">3</CompositeItem>
				</CompositeRoot>
			`;

			await render(App);

			const item1 = screen.getByTestId('1');
			const item2 = screen.getByTestId('2');
			const item3 = screen.getByTestId('3');

			await act(async () => item1.focus());

			expect(item1).toHaveAttribute('tabindex', '0');

			fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item2).toHaveAttribute('tabindex', '0');
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item3).toHaveAttribute('tabindex', '0');
			expect(item3).toHaveFocus();

			fireEvent.keyDown(item3, { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(item2).toHaveAttribute('tabindex', '0');
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2, { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(item1).toHaveAttribute('tabindex', '0');
			expect(item1).toHaveFocus();
		});

		it('uncontrolled mode', async () => {
			await render(ThreeItems);

			const item1 = screen.getByTestId('1');
			const item2 = screen.getByTestId('2');
			const item3 = screen.getByTestId('3');

			await act(async () => item1.focus());

			fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item2).toHaveAttribute('tabindex', '0');
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item3).toHaveAttribute('tabindex', '0');
			expect(item3).toHaveFocus();

			fireEvent.keyDown(item3, { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(item2).toHaveAttribute('tabindex', '0');
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2, { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(item1).toHaveAttribute('tabindex', '0');
			expect(item1).toHaveFocus();
		});

		it('uses an active item explicit index as the initial highlighted index', async () => {
			const onHighlightedIndexChange = vi.fn();

			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					let { IndexedItem, onHighlightedIndexChange } = $props();
				</script>
				<CompositeRoot highlightedIndex={0} {onHighlightedIndexChange}>
					<IndexedItem testId="two" index={2} active />
					<IndexedItem testId="zero" index={0} />
					<IndexedItem testId="one" index={1} />
				</CompositeRoot>
			`;
			await render(App, { props: { IndexedItem, onHighlightedIndexChange } });

			expect(onHighlightedIndexChange).toHaveBeenCalledWith(2);
		});

		it('keeps native input behavior when the native target differs from the synthetic target', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
				</script>
				<CompositeRoot orientation="horizontal">
					<CompositeItem data-testid="1">1</CompositeItem>
					<div data-testid="host"></div>
					<CompositeItem data-testid="2">2</CompositeItem>
				</CompositeRoot>
			`;
			await render(App);

			const item1 = screen.getByTestId('1');
			const item2 = screen.getByTestId('2');
			const host = screen.getByTestId('host');
			const input = document.createElement('input');

			input.type = 'text';
			input.value = 'abcd';
			input.setSelectionRange(2, 2);

			// Svelte delegates events through `composedPath()`, so the mocked path continues past the
			// host to the document, as a real path from inside a shadow root does. Base UI's mock
			// stops at the host because React walks its own tree instead.
			const pathFromHost = () => {
				const path: EventTarget[] = [];
				for (let node: Node | null = host; node; node = node.parentNode) path.push(node);
				return [input, ...path, window];
			};

			const focusEvent = new FocusEvent('focusin', { bubbles: true });
			Object.defineProperty(focusEvent, 'composedPath', {
				configurable: true,
				value: pathFromHost,
			});

			fireEvent(host, focusEvent);

			// Focusing a native input within a composite selects the whole value so
			// the first arrow key returns control to the textbox before moving focus.
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(4);

			await act(async () => item1.focus());

			input.setSelectionRange(1, 1);

			const keyDownEvent = new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				bubbles: true,
				cancelable: true,
			});
			Object.defineProperty(keyDownEvent, 'composedPath', {
				configurable: true,
				value: pathFromHost,
			});

			fireEvent(host, keyDownEvent);
			await flushMicrotasks();

			expect(item1).toHaveFocus();
			expect(item2).not.toHaveFocus();
		});

		it.each([
			{ orientation: 'horizontal' as const, key: 'ArrowRight', prevented: true },
			{ orientation: 'horizontal' as const, key: 'ArrowDown', prevented: false },
			{ orientation: 'vertical' as const, key: 'ArrowDown', prevented: true },
			{ orientation: 'vertical' as const, key: 'ArrowRight', prevented: false },
			{ orientation: 'both' as const, key: 'ArrowRight', prevented: true },
			{ orientation: 'both' as const, key: 'ArrowDown', prevented: true },
		])(
			'sets default prevention to $prevented for $key with $orientation orientation',
			async ({ orientation, key, prevented }) => {
				const App = svelte`
					<script lang="ts">
						import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
						import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
						let { orientation } = $props();
					</script>
					<CompositeRoot {orientation}>
						<CompositeItem data-testid="1">1</CompositeItem>
						<CompositeItem data-testid="2">2</CompositeItem>
					</CompositeRoot>
				`;
				await render(App, { props: { orientation } });

				const item1 = screen.getByTestId('1');
				await act(async () => item1.focus());

				const allowed = fireEvent.keyDown(item1, { key });
				await flushMicrotasks();

				expect(allowed).toBe(!prevented);
			},
		);

		it.skipIf(isJSDOM)('updates the order of items', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { items } = $props();
				</script>
				<CompositeRoot>
					{#each items as item (item)}
						<CompositeItem data-testid={item}>{item}</CompositeItem>
					{/each}
				</CompositeRoot>
			`;
			const { user, setProps } = await render(App, { props: { items: ['1', '2', '3'] } });
			await setProps({ items: ['1', '3', '2'] });

			const item1 = screen.getByTestId('1');
			const item3 = screen.getByTestId('3');

			await act(async () => item1.focus());
			await user.keyboard('{ArrowDown}');
			expect(item3).toHaveFocus();
		});

		it.skipIf(isJSDOM)(
			'updates the order of items when their containers are reordered',
			async () => {
				const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { groups } = $props();
				</script>
				<CompositeRoot>
					{#each groups as group (group)}
						<div role="group">
							<CompositeItem data-testid={group}>{group}</CompositeItem>
						</div>
					{/each}
				</CompositeRoot>
			`;
				const { user, setProps } = await render(App, { props: { groups: ['a', 'b', 'c'] } });
				await setProps({ groups: ['b', 'a', 'c'] });

				const itemA = screen.getByTestId('a');
				const itemB = screen.getByTestId('b');

				// The re-sort commits asynchronously (MutationObserver); once it does,
				// the roving tab stop (highlighted index 0) belongs to the first item in
				// the new DOM order.
				await waitFor(() => {
					expect(itemB).toHaveAttribute('tabindex', '0');
				});

				await act(async () => itemB.focus());
				await user.keyboard('{ArrowDown}');
				expect(itemA).toHaveFocus();
			},
		);

		describe('Home and End keys', () => {
			it('Home key moves focus to the first item', async () => {
				await render(ThreeItems, { props: { enableHomeAndEndKeys: true } });

				const item1 = screen.getByTestId('1');
				const item3 = screen.getByTestId('3');

				await act(async () => item3.focus());

				fireEvent.keyDown(item3, { key: 'Home' });
				await flushMicrotasks();

				expect(item1).toHaveAttribute('tabindex', '0');
				expect(item1).toHaveFocus();
			});

			it('End key moves focus to the last item', async () => {
				await render(ThreeItems, { props: { enableHomeAndEndKeys: true } });

				const item1 = screen.getByTestId('1');
				const item3 = screen.getByTestId('3');

				await act(async () => item1.focus());

				fireEvent.keyDown(item1, { key: 'End' });
				await flushMicrotasks();

				expect(item3).toHaveAttribute('tabindex', '0');
				expect(item3).toHaveFocus();
			});
		});

		it('calls onLoop and uses its return value', async () => {
			const onLoop = vi.fn(
				(
					_event: KeyboardEvent,
					_prevIndex: number,
					_nextIndex: number,
					_elementsRef: { current: Array<HTMLElement | null> },
				) => 1,
			);

			await render(GridRoot, { props: { TestGridItems, onLoop } });

			await act(async () => screen.getByTestId('9').focus());

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(onLoop).toHaveBeenCalledOnce();

			const [event, prevIndex, nextIndex, elementsRef] = onLoop.mock.calls[0]!;
			expect(event.key).toBe('ArrowDown');
			expect(prevIndex).toBe(8);
			expect(nextIndex).toBe(0);
			expect(elementsRef.current[8]).toBe(screen.getByTestId('9'));
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('2')).toHaveFocus();
		});

		it('does not loop or call onLoop when loopFocus is disabled', async () => {
			const onLoop = vi.fn(
				(
					_event: KeyboardEvent,
					_prevIndex: number,
					nextIndex: number,
					_elementsRef: { current: Array<HTMLElement | null> },
				) => nextIndex,
			);

			await render(GridRoot, { props: { TestGridItems, loopFocus: false, onLoop } });

			await act(async () => screen.getByTestId('9').focus());

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(onLoop).not.toHaveBeenCalled();
			expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('9')).toHaveFocus();
		});

		describe.skipIf(isJSDOM)('rtl', () => {
			it('horizontal orientation', async () => {
				await render(RtlThreeItems, { props: { orientation: 'horizontal' } });

				const item1 = screen.getByTestId('1');
				const item2 = screen.getByTestId('2');
				const item3 = screen.getByTestId('3');

				await act(async () => item1.focus());

				fireEvent.keyDown(item1, { key: 'ArrowDown' });
				await flushMicrotasks();

				fireEvent.keyDown(item1, { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(item2).toHaveAttribute('tabindex', '0');
				expect(item2).toHaveFocus();

				fireEvent.keyDown(item2, { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(item3).toHaveAttribute('tabindex', '0');
				expect(item3).toHaveFocus();

				fireEvent.keyDown(item3, { key: 'ArrowRight' });
				await flushMicrotasks();

				expect(item2).toHaveAttribute('tabindex', '0');
				expect(item2).toHaveFocus();

				fireEvent.keyDown(item2, { key: 'ArrowRight' });
				await flushMicrotasks();

				expect(item1).toHaveAttribute('tabindex', '0');
				expect(item1).toHaveFocus();

				// loop backward
				fireEvent.keyDown(item1, { key: 'ArrowRight' });
				await flushMicrotasks();

				expect(item3).toHaveAttribute('tabindex', '0');
				expect(item3).toHaveFocus();
			});

			it('both horizontal and vertical orientation', async () => {
				await render(RtlThreeItems, { props: { orientation: 'both' } });

				const item1 = screen.getByTestId('1');
				const item2 = screen.getByTestId('2');
				const item3 = screen.getByTestId('3');

				await act(async () => item1.focus());

				fireEvent.keyDown(item1, { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(item2).toHaveAttribute('tabindex', '0');
				expect(item2).toHaveFocus();

				fireEvent.keyDown(item2, { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(item3).toHaveAttribute('tabindex', '0');
				expect(item3).toHaveFocus();

				fireEvent.keyDown(item3, { key: 'ArrowRight' });
				await flushMicrotasks();

				expect(item2).toHaveAttribute('tabindex', '0');
				expect(item2).toHaveFocus();

				fireEvent.keyDown(item2, { key: 'ArrowRight' });
				await flushMicrotasks();

				expect(item1).toHaveAttribute('tabindex', '0');
				expect(item1).toHaveFocus();

				fireEvent.keyDown(item1, { key: 'ArrowDown' });
				await flushMicrotasks();

				expect(item2).toHaveAttribute('tabindex', '0');
				expect(item2).toHaveFocus();

				fireEvent.keyDown(item2, { key: 'ArrowDown' });
				await flushMicrotasks();

				expect(item3).toHaveAttribute('tabindex', '0');
				expect(item3).toHaveFocus();
			});
		});
	});

	describe('grid', () => {
		it('prevents default for grid navigation outside the configured orientation', async () => {
			await render(GridRoot, {
				props: { TestGridItems, grid: threeColsGrid, orientation: 'horizontal' },
			});

			const item1 = screen.getByTestId('1');
			await act(async () => item1.focus());

			const allowed = fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(allowed).toBe(false);
		});

		it('uniform 1x1 items', async () => {
			await render(GridRoot, {
				props: { TestGridItems, grid: threeColsGrid, enableHomeAndEndKeys: true },
			});

			await act(async () => screen.getByTestId('1').focus());

			fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('4')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowRight' });
			await flushMicrotasks();

			expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('5')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('5'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('8')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('8')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('8'), { key: 'ArrowLeft' });
			await flushMicrotasks();

			expect(screen.getByTestId('7')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('7')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('7'), { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('4')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowLeft' });
			await flushMicrotasks();

			expect(screen.getByTestId('6')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('6')).toHaveFocus();

			await act(async () => screen.getByTestId('9').focus());
			await flushMicrotasks();

			expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'Home' });
			await flushMicrotasks();

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');

			fireEvent.keyDown(screen.getByTestId('1'), { key: 'End' });
			await flushMicrotasks();

			expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
		});

		it('calls onLoop while navigating through grid cells', async () => {
			const onLoop = vi.fn(
				(
					_event: KeyboardEvent,
					_prevIndex: number,
					_nextIndex: number,
					_elementsRef: { current: Array<HTMLElement | null> },
				) => 4,
			);

			await render(GridRoot, { props: { TestGridItems, grid: threeColsGrid, onLoop } });

			await act(async () => screen.getByTestId('6').focus());

			fireEvent.keyDown(screen.getByTestId('6'), { key: 'ArrowRight' });
			await flushMicrotasks();

			expect(onLoop).toHaveBeenCalledOnce();

			const [event, prevIndex, nextIndex, elementsRef] = onLoop.mock.calls[0]!;
			expect(event.key).toBe('ArrowRight');
			expect(prevIndex).toBe(5);
			expect(nextIndex).toBe(3);
			expect(elementsRef.current[5]).toBe(screen.getByTestId('6'));
			expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('5')).toHaveFocus();
		});

		it('calls onLoop when looping vertically between rows', async () => {
			const onLoop = vi.fn(
				(
					_event: KeyboardEvent,
					_prevIndex: number,
					nextIndex: number,
					_elementsRef: { current: Array<HTMLElement | null> },
				) => nextIndex,
			);

			await render(GridRoot, { props: { TestGridItems, grid: threeColsGrid, onLoop } });

			await act(async () => screen.getByTestId('9').focus());

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(onLoop).toHaveBeenCalledTimes(1);

			const [downEvent, downPrevIndex, downNextIndex] = onLoop.mock.calls[0]!;
			expect(downEvent.key).toBe('ArrowDown');
			expect(downPrevIndex).toBe(8);
			expect(downNextIndex).toBe(2);
			expect(screen.getByTestId('3')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('3'), { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(onLoop).toHaveBeenCalledTimes(2);

			const [upEvent, upPrevIndex, upNextIndex] = onLoop.mock.calls[1]!;
			expect(upEvent.key).toBe('ArrowUp');
			expect(upPrevIndex).toBe(2);
			expect(upNextIndex).toBe(8);
			expect(screen.getByTestId('9')).toHaveFocus();
		});

		it('stays on the current item when onLoop returns prevIndex', async () => {
			const onLoop = vi.fn(
				(
					_event: KeyboardEvent,
					prevIndex: number,
					_nextIndex: number,
					_elementsRef: { current: Array<HTMLElement | null> },
				) => prevIndex,
			);

			await render(GridRoot, {
				props: { TestGridItems, grid: threeColsGrid, orientation: 'horizontal', onLoop },
			});

			await act(async () => screen.getByTestId('9').focus());

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowRight' });
			await flushMicrotasks();

			expect(onLoop).toHaveBeenCalledTimes(1);
			expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('9')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(onLoop).toHaveBeenCalledTimes(2);
			expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('9')).toHaveFocus();
		});

		it('does not loop or call onLoop when loopFocus is disabled', async () => {
			const onLoop = vi.fn(
				(
					_event: KeyboardEvent,
					_prevIndex: number,
					nextIndex: number,
					_elementsRef: { current: Array<HTMLElement | null> },
				) => nextIndex,
			);

			await render(GridRoot, {
				props: { TestGridItems, grid: threeColsGrid, loopFocus: false, onLoop },
			});

			await act(async () => screen.getByTestId('9').focus());

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('9')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('9'), { key: 'ArrowRight' });
			await flushMicrotasks();

			expect(onLoop).not.toHaveBeenCalled();
			expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('9')).toHaveFocus();
		});

		it('skips disabled indices', async () => {
			await render(GridRoot, {
				props: { TestGridItems, grid: threeColsGrid, disabledIndices: [4] },
			});

			await act(async () => screen.getByTestId('2').focus());

			fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('8')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('8')).toHaveFocus();
		});

		it('packs items into earlier gaps when dense', async () => {
			await render(ThreeItems, {
				props: {
					grid: gridNavigation({
						cols: 2,
						dense: true,
						itemSizes: [
							{ width: 1, height: 1 },
							{ width: 2, height: 1 },
							{ width: 1, height: 1 },
						],
					}),
				},
			});

			// Item 2 is too wide for the first row, so dense packing backfills
			// item 3 into the gap next to item 1. Without `dense`, that cell stays
			// empty and item 3 is placed below item 2.
			await act(async () => screen.getByTestId('1').focus());

			fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowRight' });
			await flushMicrotasks();

			expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('3')).toHaveFocus();

			fireEvent.keyDown(screen.getByTestId('3'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('2')).toHaveFocus();
		});

		describe.skipIf(isJSDOM)('rtl', () => {
			it('horizontal orientation', async () => {
				await render(RtlGridRoot, {
					props: {
						TestGridItems,
						grid: threeColsGrid,
						orientation: 'horizontal',
						enableHomeAndEndKeys: true,
					},
				});

				await act(async () => screen.getByTestId('1').focus());

				fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('2')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('3')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('3'), { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('4')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('5')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('5'), { key: 'Home' });
				await flushMicrotasks();

				expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');

				fireEvent.keyDown(screen.getByTestId('1'), { key: 'End' });
				await flushMicrotasks();

				expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');
			});

			it('both horizontal and vertical orientation', async () => {
				await render(RtlGridRoot, {
					props: {
						TestGridItems,
						grid: threeColsGrid,
						orientation: 'both',
						enableHomeAndEndKeys: true,
					},
				});

				await act(async () => screen.getByTestId('1').focus());

				fireEvent.keyDown(screen.getByTestId('1'), { key: 'ArrowDown' });
				await flushMicrotasks();

				expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('4')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('4'), { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(screen.getByTestId('5')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('5')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('5'), { key: 'ArrowDown' });
				await flushMicrotasks();

				expect(screen.getByTestId('8')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('8')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('8'), { key: 'ArrowRight' });
				await flushMicrotasks();

				expect(screen.getByTestId('7')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('7')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('7'), { key: 'ArrowUp' });
				await flushMicrotasks();

				expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('4')).toHaveFocus();

				fireEvent.keyDown(screen.getByTestId('4'), { key: 'End' });
				await flushMicrotasks();

				expect(screen.getByTestId('9')).toHaveAttribute('tabindex', '0');

				fireEvent.keyDown(screen.getByTestId('9'), { key: 'Home' });
				await flushMicrotasks();

				expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
			});

			it('uses the forward edge when navigating from a spanning item', async () => {
				await render(RtlThreeItems, {
					props: {
						grid: gridNavigation({
							cols: 3,
							itemSizes: [
								{ width: 1, height: 1 },
								{ width: 2, height: 1 },
								{ width: 1, height: 1 },
							],
						}),
						orientation: 'both',
					},
				});

				await act(async () => screen.getByTestId('2').focus());

				fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowLeft' });
				await flushMicrotasks();

				expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
				expect(screen.getByTestId('1')).toHaveFocus();
			});
		});
	});

	describe('prop: disabledIndices', () => {
		it('moves the initial tab stop to the first enabled item when the default item is disabled', async () => {
			await render(ThreeItems, { props: { disabledIndices: [0] } });

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '-1');
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '-1');
		});

		it('keeps the initial tab stop when all items are disabled', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
				</script>
				<CompositeRoot disabledIndices={[0, 1]}>
					<CompositeItem data-testid="1" />
					<CompositeItem data-testid="2" />
				</CompositeRoot>
			`;
			await render(App);

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
		});

		it('disables navigating item when their index is included', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let highlightedIndex = $state(0);
				</script>
				<CompositeRoot
					{highlightedIndex}
					onHighlightedIndexChange={(index) => (highlightedIndex = index)}
					disabledIndices={[1]}
				>
					<CompositeItem data-testid="1" />
					<CompositeItem data-testid="2" />
					<CompositeItem data-testid="3" />
				</CompositeRoot>
			`;

			await render(App);

			const item1 = screen.getByTestId('1');
			const item3 = screen.getByTestId('3');

			await act(async () => item1.focus());

			fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item3).toHaveAttribute('tabindex', '0');
			expect(item3).toHaveFocus();

			fireEvent.keyDown(item3, { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(item1).toHaveAttribute('tabindex', '0');
			expect(item1).toHaveFocus();
		});

		it('allows navigating items disabled in the DOM when their index is excluded', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let highlightedIndex = $state(0);
					// testing library refuses to focus disabled interactive elements
					const disabledSpan = { 'data-disabled': '', 'aria-disabled': 'true', disabled: true };
				</script>
				{#snippet span({ children, ...props })}
					<span {...props} {...disabledSpan}>{@render children?.()}</span>
				{/snippet}
				<CompositeRoot
					{highlightedIndex}
					onHighlightedIndexChange={(index) => (highlightedIndex = index)}
					disabledIndices={[]}
				>
					<CompositeItem data-testid="1" render={span} />
					<CompositeItem data-testid="2" render={span} />
					<CompositeItem data-testid="3" render={span} />
				</CompositeRoot>
			`;

			await render(App);

			const item1 = screen.getByTestId('1');
			const item2 = screen.getByTestId('2');
			const item3 = screen.getByTestId('3');

			await act(async () => item1.focus());

			fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item2).toHaveAttribute('tabindex', '0');
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item3).toHaveAttribute('tabindex', '0');
			expect(item3).toHaveFocus();

			fireEvent.keyDown(item3, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(item1).toHaveAttribute('tabindex', '0');
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowUp' });
			await flushMicrotasks();

			expect(item3).toHaveAttribute('tabindex', '0');
			expect(item3).toHaveFocus();
		});
	});

	describe('item removal', () => {
		it('keeps the tab stop on the highlighted item when an earlier item is removed', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { showFirst } = $props();
				</script>
				<CompositeRoot>
					{#if showFirst}<CompositeItem data-testid="1" />{/if}
					<CompositeItem data-testid="2" />
					<CompositeItem data-testid="3" />
					<CompositeItem data-testid="4" />
				</CompositeRoot>
			`;

			const { setProps } = await render(App, { props: { showFirst: true } });

			const item1 = screen.getByTestId('1');
			await act(async () => item1.focus());

			fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowDown' });
			await flushMicrotasks();

			const item3 = screen.getByTestId('3');
			expect(item3).toHaveAttribute('tabindex', '0');

			await setProps({ showFirst: false });

			expect(item3).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
			expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '-1');

			// navigation continues from the item that holds the tab stop
			fireEvent.keyDown(item3, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('4')).toHaveFocus();
		});

		it('moves the tab stop back into range when the highlighted item is removed', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { showLast } = $props();
				</script>
				<CompositeRoot>
					<CompositeItem data-testid="1" />
					<CompositeItem data-testid="2" />
					{#if showLast}<CompositeItem data-testid="3" />{/if}
				</CompositeRoot>
			`;

			const { setProps } = await render(App, { props: { showLast: true } });

			const item1 = screen.getByTestId('1');
			await act(async () => item1.focus());

			fireEvent.keyDown(item1, { key: 'ArrowDown' });
			await flushMicrotasks();

			fireEvent.keyDown(screen.getByTestId('2'), { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');

			await setProps({ showLast: false });

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
		});

		it('moves the tab stop to the active item when the highlighted item is removed', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { showLast } = $props();
				</script>
				<CompositeRoot>
					<CompositeItem data-testid="1" />
					<CompositeItem data-testid="2" />
					<CompositeItem data-testid="3" data-composite-item-active="" />
					{#if showLast}<CompositeItem data-testid="4" />{/if}
				</CompositeRoot>
			`;

			const { setProps } = await render(App, { props: { showLast: true } });

			const item3 = screen.getByTestId('3');
			expect(item3).toHaveAttribute('tabindex', '0');

			await act(async () => item3.focus());

			fireEvent.keyDown(item3, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');

			await setProps({ showLast: false });

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '-1');
			expect(item3).toHaveAttribute('tabindex', '0');
		});

		it('skips items that cannot hold the tab stop', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { showLast } = $props();
				</script>
				<CompositeRoot>
					<CompositeItem data-testid="1" style="display: none" />
					<CompositeItem data-testid="2" aria-disabled="true" />
					<CompositeItem data-testid="3" />
					{#if showLast}<CompositeItem data-testid="4" />{/if}
				</CompositeRoot>
			`;

			const { setProps } = await render(App, { props: { showLast: true } });

			const item3 = screen.getByTestId('3');
			expect(item3).toHaveAttribute('tabindex', '0');

			await act(async () => item3.focus());

			fireEvent.keyDown(item3, { key: 'ArrowDown' });
			await flushMicrotasks();

			expect(screen.getByTestId('4')).toHaveAttribute('tabindex', '0');

			await setProps({ showLast: false });

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '-1');
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
			expect(item3).toHaveAttribute('tabindex', '0');
		});

		it('keeps the tab stop in range when no item can hold it', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
					let { showLast } = $props();
				</script>
				<CompositeRoot>
					<CompositeItem data-testid="1" aria-disabled="true" />
					<CompositeItem data-testid="2" aria-disabled="true" />
					{#if showLast}<CompositeItem data-testid="3" />{/if}
				</CompositeRoot>
			`;

			const { setProps } = await render(App, { props: { showLast: true } });

			expect(screen.getByTestId('3')).toHaveAttribute('tabindex', '0');

			await setProps({ showLast: false });

			expect(screen.getByTestId('1')).toHaveAttribute('tabindex', '0');
			expect(screen.getByTestId('2')).toHaveAttribute('tabindex', '-1');
		});
	});

	describe('prop: modifierKeys', () => {
		it('prevents arrow key navigation when any modifier key is pressed by default', async () => {
			const App = svelte`
				<script lang="ts">
					import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
					import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
				</script>
				<CompositeRoot>
					<CompositeItem data-testid="1">1</CompositeItem>
					<CompositeItem data-testid="2">2</CompositeItem>
				</CompositeRoot>
			`;
			await render(App);

			const item1 = screen.getByTestId('1');

			await act(async () => item1.focus());

			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', shiftKey: true });
			await flushMicrotasks();
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', ctrlKey: true });
			await flushMicrotasks();
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', altKey: true });
			await flushMicrotasks();
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', metaKey: true });
			await flushMicrotasks();
			expect(item1).toHaveFocus();
		});

		it('specifies allowed modifier keys that do not prevent arrow key navigation when pressed', async () => {
			await render(ThreeItems, { props: { modifierKeys: ['Alt', 'Meta'] } });

			const item1 = screen.getByTestId('1');
			const item2 = screen.getByTestId('2');
			const item3 = screen.getByTestId('3');

			await act(async () => item1.focus());

			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', shiftKey: true });
			await flushMicrotasks();
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', ctrlKey: true });
			await flushMicrotasks();
			expect(item1).toHaveFocus();

			fireEvent.keyDown(item1, { key: 'ArrowDown', altKey: true });
			await flushMicrotasks();
			expect(item2).toHaveFocus();

			fireEvent.keyDown(item2, { key: 'ArrowDown', metaKey: true });
			await flushMicrotasks();
			expect(item3).toHaveFocus();
		});
	});
});

// `NestedItem`: a CompositeItem button that forwards the outer item's props, ref included.
const NestedItem = svelte`
	<script lang="ts">
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		let props = $props();
		const UNFOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: false };
	</script>
	<CompositeItem tag="button" metadata={UNFOCUSABLE_DISABLED} {...props} />
`;

const NestedItemsRoot = svelte`
	<script lang="ts">
		import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		let { NestedItem } = $props();
		const FOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: true };
		let itemMap = $state.raw(new Map());
		const disabledIndices = $derived.by(() => {
			const output: number[] = [];
			itemMap.forEach((metadata) => {
				if (metadata.disabled && !metadata.focusableWhenDisabled) {
					output.push(metadata.index);
				}
			});
			return output;
		});
	</script>
	<CompositeRoot orientation="horizontal" {disabledIndices} onMapChange={(map) => (itemMap = map)}>
		<CompositeItem tag="button" metadata={FOCUSABLE_DISABLED} data-testid="first" />
		<CompositeItem tag="button" metadata={FOCUSABLE_DISABLED}>
			{#snippet render(props)}<NestedItem {...props} data-testid="second" />{/snippet}
		</CompositeItem>
		<CompositeItem tag="button" metadata={FOCUSABLE_DISABLED}>
			{#snippet render(props)}<NestedItem {...props} data-testid="third" />{/snippet}
		</CompositeItem>
	</CompositeRoot>
`;

// `DynamicNestedItem`: only the inner registration data changes; the outer item's stays put.
const DynamicNestedItem = svelte`
	<script lang="ts">
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		let { revision, ...other } = $props();
		const metadata = $derived({ disabled: true, focusableWhenDisabled: false, revision });
	</script>
	<CompositeItem tag="button" {metadata} {...other} />
`;

const DynamicNestedRoot = svelte`
	<script lang="ts">
		import CompositeRoot from '../../../../src/base/react/internals/composite/root/CompositeRoot.svelte';
		import CompositeItem from '../../../../src/base/react/internals/composite/item/CompositeItem.svelte';
		let { DynamicNestedItem, onMapChange } = $props();
		const FOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: true };
		let revision = $state(0);
	</script>
	<button type="button" onclick={() => (revision += 1)}>Update inner</button>
	<CompositeRoot orientation="horizontal" {onMapChange}>
		<CompositeItem tag="button" metadata={FOCUSABLE_DISABLED}>
			{#snippet render(props)}<DynamicNestedItem {...props} data-testid="shared" {revision} />{/snippet}
		</CompositeItem>
	</CompositeRoot>
`;

interface NestedItemMetadata {
	disabled: boolean;
	focusableWhenDisabled: boolean;
}

describe.each([false])('nested Composite items (strict: %s)', (strict) => {
	const { render } = createRenderer();

	it('keeps outer metadata and focus navigation when items share a DOM node', async () => {
		expect(strict).toBe(false);
		const { user } = await render(NestedItemsRoot, { props: { NestedItem } });
		const first = screen.getByTestId('first');
		const second = screen.getByTestId('second');
		const third = screen.getByTestId('third');

		await user.tab();
		expect(first).toHaveFocus();

		await user.keyboard('{ArrowRight}');
		await waitFor(() => {
			expect(second).toHaveFocus();
		});

		await user.keyboard('{ArrowRight}');
		await waitFor(() => {
			expect(third).toHaveFocus();
		});
	});

	it('keeps the outer registration when only the inner item updates', async () => {
		expect(strict).toBe(false);
		const onMapChange = vi.fn();
		const { user } = await render(DynamicNestedRoot, {
			props: { DynamicNestedItem, onMapChange },
		});
		const shared = screen.getByTestId('shared');
		const publishedMetadata = () =>
			(onMapChange.mock.lastCall?.[0] as Map<Node, NestedItemMetadata>)?.get(shared);

		// Both items register the same node; the outer ref attaches last and owns the entry.
		expect(publishedMetadata()).toMatchObject({ focusableWhenDisabled: true });

		// Updating only the inner item must not hand it ownership. Registration precedence comes
		// from ref attachment order, so the inner item cannot republish on its own.
		await user.click(screen.getByRole('button', { name: 'Update inner' }));

		expect(publishedMetadata()).toMatchObject({ focusableWhenDisabled: true });
	});
});
