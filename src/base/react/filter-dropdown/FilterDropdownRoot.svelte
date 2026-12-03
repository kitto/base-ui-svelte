<!--
	Svelte port of packages/react/src/filter-dropdown/root/FilterDropdownRoot.tsx @ v1.9.0
	Holds the filter query, matches it against the registered items, and publishes the result. The
	host owns list navigation; this root moves the highlight through `setActiveIndex`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
	import { getFilter } from '../internals/filter.js';
	import { useBaseUiId } from '../internals/useBaseUiId.js';
	import { useItemRegistry } from '../internals/useItemRegistry.svelte.js';
	import {
		setFilterDropdownItemContext,
		setFilterDropdownRootContext,
		setFilterDropdownValueContext,
		useFilterDropdownItemContext,
		type FilterDropdownFilter,
		type FilterDropdownItemContext,
		type FilterDropdownItemRegistration,
		type FilterDropdownRootChangeEventDetails,
		type FilterDropdownRootContext,
	} from './FilterDropdownRootContext.svelte.js';
	import { FilterDropdownStore } from './store.js';

	interface Props {
		children?: Snippet | undefined;
		/** Whether the popup is currently open. */
		open: boolean;
		/** Whether the filter controls should be disabled. */
		disabled?: boolean | undefined;
		/** Whether the popup opened from the keyboard, so the input starts with its focus ring. */
		openedByKeyboard?: boolean | undefined;
		/** Locale used for filtering comparisons. */
		locale?: Intl.LocalesArgument | undefined;
		/** The filter input value. */
		value: string;
		/** Query used for filtering when it differs from the input value, such as while closing. */
		query?: string | undefined;
		/** Event handler called when the filter input value changes. */
		onValueChange?:
			| ((value: string, eventDetails: FilterDropdownRootChangeEventDetails) => void)
			| undefined;
		/** Custom filter logic used when filtering items. Pass `null` to turn filtering off. */
		filter?: FilterDropdownFilter | null | undefined;
		/** Whether the first matching item should be highlighted automatically. */
		autoHighlight?: boolean | 'always' | undefined;
		/** ID of a trigger rendered outside this root. */
		triggerId?: string | null | undefined;
		/** The host's DOM-ordered list of item elements. */
		listRef: { current: Array<HTMLElement | null> };
		/** Reads the host's highlighted index. */
		getActiveIndex: () => number | null;
		/** Moves the host's highlight. */
		setActiveIndex: (index: number | null) => void;
		/** The host's ref for the input, which holds real focus while the list is navigated. */
		focusOwnerRef?: { current: HTMLElement | null } | undefined;
	}

	let {
		children,
		open,
		disabled = false,
		openedByKeyboard = false,
		locale,
		value,
		query,
		onValueChange,
		filter,
		autoHighlight = false,
		triggerId: triggerIdProp,
		listRef,
		getActiveIndex,
		setActiveIndex,
		focusOwnerRef: focusOwnerRefProp,
	}: Props = $props();

	const uid = $props.id();
	const parentItemContext = useFilterDropdownItemContext(true);

	let renderedListId = $state<string | undefined>(undefined);
	let inputFocusVisible = $state(untrack(() => openedByKeyboard));
	let keyboardModality = $state(untrack(() => openedByKeyboard));
	let previousOpenedByKeyboard = untrack(() => openedByKeyboard);

	// Both reset when the host reports a new value.
	$effect.pre(() => {
		const next = openedByKeyboard;
		if (next !== previousOpenedByKeyboard) {
			previousOpenedByKeyboard = next;
			inputFocusVisible = next;
			keyboardModality = next;
		}
	});

	const registry = useItemRegistry<symbol, FilterDropdownItemRegistration>();
	const liveItems = registry.liveItems;

	const defaultId = useBaseUiId(undefined, uid);
	const store = new FilterDropdownStore();

	// The count is published as items register, not with the next registry snapshot, so a
	// `Menu.Empty` mounting alongside the items never reads a stale zero.
	function registerItem(id: symbol, item: FilterDropdownItemRegistration) {
		const unregister = registry.registerItem(id, item);
		store.set('registeredItemCount', liveItems.size);
		return () => {
			unregister();
			store.set('registeredItemCount', liveItems.size);
		};
	}

	const fallbackFocusOwnerRef: { current: HTMLElement | null } = { current: null };
	let lastFilterQuery: string | null = null;

	const defaultMatchItem = $derived(getFilter({ locale }).contains);

	const focusOwnerRef = $derived(focusOwnerRefProp ?? fallbackFocusOwnerRef);
	const filterQuery = $derived((query ?? value).trim());
	// An unused filter must not re-run auto-highlighting.
	const matchItem = $derived(
		filterQuery === '' || filter === null ? null : (filter ?? defaultMatchItem),
	);
	const autoHighlightEnabled = $derived(
		open && (autoHighlight === 'always' || (autoHighlight !== false && filterQuery !== '')),
	);
	const defaultListId = $derived(defaultId ? `${defaultId}-list` : undefined);
	const listId = $derived((renderedListId ?? defaultListId) || undefined);
	// The host owns the trigger. `null` and `''` both mean no element carries an id to point at.
	const triggerId = $derived(triggerIdProp || undefined);

	function handleValueChange(
		nextValue: string,
		eventDetails: FilterDropdownRootChangeEventDetails,
	) {
		onValueChange?.(nextValue, eventDetails);
		// Indexes are positional, so a kept highlight would land on whatever fills its slot.
		// With `autoHighlight`, the filtering effect below places the highlight instead.
		if (!eventDetails.isCanceled && !autoHighlight) {
			setActiveIndex(null);
		}
	}

	function handleItemsChange(previousItems: readonly (HTMLElement | null)[]) {
		const items = listRef.current;
		const activeIndex = getActiveIndex();

		// A positional highlight must not silently move to another item. A change that leaves the
		// highlighted item in place keeps it.
		if (
			activeIndex != null &&
			items[activeIndex] != null &&
			items[activeIndex] === previousItems[activeIndex]
		) {
			return;
		}

		setActiveIndex(autoHighlightEnabled && items.length > 0 ? 0 : null);
	}

	// Re-runs on the registry snapshot and on the committed query, because a controlled consumer
	// can reject a proposed change. It reads the live registry so items registered in this flush
	// count before their snapshot.
	useIsoLayoutEffect(
		() => {
			if (!open && query === undefined) {
				return;
			}

			const queryChanged = lastFilterQuery !== null && lastFilterQuery !== filterQuery;
			lastFilterQuery = filterQuery;

			if (matchItem === null) {
				store.set('visibleItemIds', null);
				if (autoHighlightEnabled && liveItems.size > 0) {
					if (queryChanged || getActiveIndex() == null) {
						setActiveIndex(0);
					}
				} else if (filterQuery === '' && queryChanged) {
					setActiveIndex(null);
				}
				return;
			}

			const currentIds = store.getSnapshot().visibleItemIds;
			// The popup's content mounts after the root opens. Publishing an empty result before
			// anything registered would hide every item as it arrives and remount the matches.
			if (currentIds === null && liveItems.size === 0) {
				return;
			}

			const nextIds = new Set<symbol>();
			let hasNewMatch = currentIds === null;
			liveItems.forEach(({ getText }, id) => {
				const text = getText();
				if (text != null && matchItem(text, filterQuery)) {
					nextIds.add(id);
					hasNewMatch ||= !currentIds?.has(id);
				}
			});

			if (hasNewMatch || currentIds?.size !== nextIds.size) {
				if (autoHighlightEnabled && nextIds.size > 0) {
					setActiveIndex(0);
				} else if (currentIds !== null || queryChanged) {
					setActiveIndex(null);
				}
				store.set('visibleItemIds', nextIds);
			} else if (autoHighlightEnabled && queryChanged && nextIds.size > 0) {
				setActiveIndex(0);
			}
		},
		() => [open, query, filterQuery, registry.items, matchItem, autoHighlightEnabled],
	);

	const contextValue: FilterDropdownRootContext = {
		get open() {
			return open;
		},
		get disabled() {
			return disabled;
		},
		get inputFocusVisible() {
			return inputFocusVisible;
		},
		setInputFocusVisible(visible) {
			inputFocusVisible = visible;
		},
		get keyboardModality() {
			return keyboardModality;
		},
		setKeyboardModality(next) {
			keyboardModality = next;
		},
		get autoHighlight() {
			return autoHighlight;
		},
		get triggerId() {
			return triggerId;
		},
		get defaultListId() {
			return defaultListId;
		},
		get listId() {
			return listId;
		},
		setRenderedListId(id) {
			renderedListId = id;
		},
		get focusOwnerRef() {
			return focusOwnerRef;
		},
		setActiveIndex(index) {
			setActiveIndex(index);
		},
		onItemsChange: handleItemsChange,
		onValueChange: handleValueChange,
	};

	const itemContextValue: FilterDropdownItemContext = {
		parent: parentItemContext,
		store,
		registerItem,
		get listRef() {
			return listRef;
		},
	};

	setFilterDropdownItemContext(itemContextValue);
	setFilterDropdownRootContext(contextValue);
	setFilterDropdownValueContext({
		get current() {
			return query ?? value;
		},
	});
</script>

{@render children?.()}
