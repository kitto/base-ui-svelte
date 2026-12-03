<!--
	Ported from mui/base-ui packages/react/src/combobox/root/AriaCombobox.tsx @ v1.9.0
	Svelte: callbacks read the values of the last flush through `committed`, as React's stable
	callbacks read the last render's. `inputRef` binds the hidden input. React's `onChange` on the
	hidden input is the DOM `input` event.
-->
<script lang="ts" generics="Value = any, Mode extends SelectionMode = 'none', Item = Value">
	import { untrack } from 'svelte';
	import { getOverflowAncestors, isHTMLElement } from '@floating-ui/utils/dom';
	import { visuallyHidden, visuallyHiddenInput } from '../../../utils/visuallyHidden.js';
	import { useControlled } from '../../../utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { ReactStore } from '../../../utils/store/index.js';
	import { EMPTY_ARRAY, EMPTY_OBJECT, NOOP } from '../../../utils/empty.js';
	import { useClick } from '../../floating-ui-react/hooks/useClick.svelte.js';
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { useFloatingRootContext } from '../../floating-ui-react/hooks/useFloatingRootContext.svelte.js';
	import { useListNavigation } from '../../floating-ui-react/hooks/useListNavigation.svelte.js';
	import { gridNavigation } from '../../floating-ui-react/hooks/gridNavigation.js';
	import { provideReactTreeScope } from '../../floating-ui-react/utils/reactTreeScope.js';
	import {
		activeElement,
		closest,
		contains,
		getTarget,
	} from '../../floating-ui-react/utils/element.js';
	import type { ElementProps } from '../../floating-ui-react/types.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import { getHighlightReason } from '../../utils/getHighlightReason.js';
	import {
		setComboboxDerivedItemsContext,
		setComboboxFloatingContext,
		setComboboxHasItemsContext,
		setComboboxInputValueContext,
		setComboboxRootContext,
	} from './ComboboxRootContext.js';
	import { selectors } from '../store.js';
	import type { ComboboxStoreContext, State as StoreState } from '../store.js';
	import {
		attachPreventUnmountOnClose,
		FOCUSABLE_POPUP_PROPS,
	} from '../../utils/popups/popupStoreUtils.svelte.js';
	import { useFieldRootContext } from '../../internals/field-root-context/FieldRootContext.svelte.js';
	import { useRegisterFieldControl } from '../../internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFormContext } from '../../internals/form-context/FormContext.js';
	import { useLabelableId } from '../../internals/labelable-provider/useLabelableId.svelte.js';
	import { createCollatorItemFilter } from './utils/index.js';
	import type { FilterItemToString } from './utils/index.js';
	import { useCoreFilter } from './utils/useFilter.js';
	import { useUnmountAfterClose } from '../../internals/useUnmountAfterClose.svelte.js';
	import { useOpenInteractionType } from '../../utils/useOpenInteractionType.svelte.js';
	import { isScrollableY } from '../../utils/scrollable.js';
	import type { HTMLProps } from '../../internals/types.js';
	import { useValueChanged } from '../../internals/useValueChanged.svelte.js';
	import { mergeProps, styleToString } from '../../../../internal/merge-props.js';
	import type { BaseUIEvent } from '../../../../internal/merge-props.js';
	import type { Group } from '../../internals/resolveValueLabel.js';
	import {
		flattenLeafItems,
		isGroupedItems,
		stringifyAsLabel,
		stringifyAsValue,
	} from '../../internals/resolveValueLabel.js';
	import {
		compareItemEquality,
		defaultItemEquality,
		findItemIndex,
		findSelectionIndex,
		isSelectedValueDirty,
		removeItem,
		selectedValueIncludes,
	} from '../../internals/itemEquality.js';
	import { INITIAL_LAST_HIGHLIGHT, NO_ACTIVE_VALUE } from './utils/constants.js';
	import { useDirection } from '../../internals/direction-context/DirectionContext.svelte.js';
	import { findCollectionItem } from '../items/itemCollection.js';
	import type { ItemCollection } from '../items/itemCollection.js';
	import type { AriaCombobox, AriaComboboxProps, SelectionMode } from './AriaCombobox.types.js';

	let {
		id: idProp,
		onOpenChangeComplete: onOpenChangeCompleteProp,
		defaultSelectedValue = null,
		selectedValue: selectedValueProp,
		onSelectedValueChange,
		defaultInputValue,
		inputValue: inputValueProp,
		open: openProp,
		defaultOpen = false,
		selectionMode,
		onItemHighlighted: onItemHighlightedProp,
		name: nameProp,
		form,
		disabled: disabledProp = false,
		readOnly = false,
		required = false,
		inputRef: inputRefProp = $bindable(),
		grid = false,
		items: itemsProp,
		filteredItems: filteredItemsProp,
		filter: filterProp,
		filterQuery: filterQueryProp,
		openOnInputClick = true,
		autoHighlight = false,
		keepHighlight = false,
		highlightItemOnHover = true,
		loopFocus = true,
		itemToStringLabel: itemToStringLabelProp,
		itemToStringValue,
		isItemEqualToValue = defaultItemEquality,
		virtualized = false,
		inline: inlineProp = false,
		fillInputOnItemPress = true,
		modal = false,
		limit = -1,
		autoComplete = 'list',
		formAutoComplete,
		locale,
		submitOnItemClick = false,
		onOpenChange,
		onInputValueChange,
		actionsRef,
		onSelectedValueCommit,
		onInputValueCommit,
		children,
	}: AriaComboboxProps<Value, Mode, Item> = $props();

	const uid = $props.id();

	const { clearErrors } = useFormContext();
	const field = useFieldRootContext();
	const { setDirty, setFilled, setTouched, setFocused, validation } = field;

	const direction = useDirection();
	const idGetter = useLabelableId(() => ({ id: idProp }), uid);
	const id = $derived(idGetter());
	const collatorFilter = $derived(useCoreFilter({ locale }));

	// Plain items are arrays; normalized `createItems()` collections are objects.
	const collection = $derived(
		Array.isArray(itemsProp)
			? null
			: (itemsProp as unknown as ItemCollection<Item, Value> | undefined),
	);

	$effect.pre(() => {
		if (collection && typeof collection.label !== 'function') {
			throw new Error(
				'Base UI: the `items` prop received an object that is not a collection, ' +
					'so its items cannot be read. Pass an array of items, an array of groups with items, ' +
					'or the result of `createItems()`. ' +
					'See https://base-ui.com/react/components/combobox#createitems',
			);
		}
	});

	const items = $derived(
		(collection ? collection.data : itemsProp) as
			| readonly Item[]
			| readonly Group<Item>[]
			| undefined,
	);
	const itemToValue = $derived(collection?.value);

	// A projected collection's items live in the source domain, not the selection-value domain the
	// store matches against, so they are withheld from the store.
	const storeItems = $derived(itemToValue ? undefined : items);

	// The externally filtered items projected to their selection values, with a lookup back to the
	// source items.
	const externalWindow = $derived.by(() => {
		if (!filteredItemsProp || !itemToValue) {
			return undefined;
		}
		const toValue = itemToValue;
		const flat = flattenLeafItems(filteredItemsProp as readonly any[]);
		const values = flat.map((item) => toValue(item));
		let valueToItem: Map<any, any> | undefined;

		return {
			values,
			findItem(itemValue: any, isEqual: (item: any, value: any) => boolean) {
				if (!valueToItem) {
					valueToItem = new Map();
					for (let i = 0; i < values.length; i += 1) {
						if (!valueToItem.has(values[i])) {
							valueToItem.set(values[i], flat[i]);
						}
					}
				}

				return findCollectionItem(valueToItem, itemValue, isEqual);
			},
		};
	});

	// Labels selection values from current props only: collection data first, then the current
	// external window, then the prop.
	const itemToStringLabel = $derived.by(() => {
		const currentCollection = collection;
		if (!currentCollection) {
			return itemToStringLabelProp as ((item: any) => string) | undefined;
		}
		const currentWindow = externalWindow;
		const labelProp = itemToStringLabelProp as ((item: any) => string) | undefined;
		const isEqual = isItemEqualToValue as (a: any, b: any) => boolean;
		return (itemValue: any) => {
			return currentCollection.label(itemValue, isEqual, (unresolvedValue: any) => {
				const externalItem = currentWindow?.findItem(unresolvedValue, isEqual);
				if (externalItem != null) {
					return currentCollection.itemLabel(externalItem);
				}
				return stringifyAsLabel(unresolvedValue, labelProp);
			});
		};
	});

	const filterItemToString = $derived.by<FilterItemToString | undefined>(() => {
		const currentCollection = collection;
		if (!currentCollection) {
			return itemToStringLabelProp as FilterItemToString | undefined;
		}
		const labelOf = itemToStringLabel;
		return Object.assign((item: any) => currentCollection.itemLabel(item), {
			selected: (value: any) => stringifyAsLabel(value, labelOf),
		});
	});

	function stringifyValueLabel(item: any) {
		return stringifyAsLabel(item, itemToStringLabel);
	}

	let queryChangedAfterOpen = $state(false);
	let closeQuery = $state<string | null>(null);
	const previousCloseQueryRef = { current: untrack(() => closeQuery) };

	const listRef: { current: Array<HTMLElement | null> } = { current: [] };
	const labelsRef: { current: Array<string | null> } = { current: [] };
	const popupRef: { current: HTMLDivElement | null } = { current: null };
	const inputRef: { current: HTMLInputElement | null } = { current: null };
	const startDismissRef: { current: HTMLSpanElement | null } = { current: null };
	const endDismissRef: { current: HTMLSpanElement | null } = { current: null };
	const emptyRef: { current: HTMLDivElement | null } = { current: null };
	const hadInputClearRef = { current: false };
	const chipsContainerRef: { current: HTMLDivElement | null } = { current: null };
	const clearRef: { current: HTMLButtonElement | null } = { current: null };
	const selectionEventRef: { current: MouseEvent | PointerEvent | KeyboardEvent | null } = {
		current: null,
	};
	const lastHighlightRef: { current: { value: any; index: number } } = {
		current: INITIAL_LAST_HIGHLIGHT,
	};
	const pendingQueryHighlightRef: {
		current: null | {
			hasQuery: boolean;
			selection?: boolean | undefined;
			// The value a selection-driven clear just added, so the restore can keep it
			// highlighted instead of returning to the open anchor.
			toggledValue?: any;
		};
	} = { current: null };

	/**
	 * Contains the currently visible list of item values post-filtering.
	 */
	const valuesRef: { current: any[] } = { current: [] };
	/**
	 * The item element that received the last `pointerdown`, used to detect whether a
	 * `mouseup` on an item belongs to a drag-select gesture that started elsewhere.
	 */
	const pointerDownItemRef: { current: Element | null } = { current: null };

	const disabled = $derived(field.disabled || disabledProp);
	const name = $derived(field.name ?? nameProp);
	const multiple = $derived(selectionMode === 'multiple');
	const single = $derived(selectionMode === 'single');
	const hasInputValue = $derived(inputValueProp !== undefined || defaultInputValue !== undefined);
	const hasItems = $derived(items !== undefined);
	const hasFilteredItemsProp = $derived(filteredItemsProp !== undefined);

	const autoHighlightMode = $derived.by<false | 'input-change' | 'always'>(() => {
		if (autoHighlight === 'always') {
			return 'always';
		}
		return autoHighlight ? 'input-change' : false;
	});

	const selectedValueState = useControlled<any>({
		controlled: () => selectedValueProp,
		default: () =>
			selectionMode === 'multiple' ? (defaultSelectedValue ?? EMPTY_ARRAY) : defaultSelectedValue,
		name: 'Combobox',
		state: 'selectedValue',
	});
	const selectedValue = $derived(selectedValueState.value);

	const filter = $derived.by(() => {
		if (filterProp === null) {
			return () => true;
		}
		if (filterProp !== undefined) {
			return filterProp as (
				item: any,
				query: string,
				itemToString?: (item: any) => string,
			) => boolean;
		}
		// `shouldBypassFiltering` already empties the query whenever a single selection's label
		// matches it exactly, so the filter never needs a selection-aware variant here.
		return createCollatorItemFilter(collatorFilter, filterItemToString);
	});

	// If neither inputValue nor defaultInputValue are provided, derive it from the
	// selected value for single mode so the input reflects the selection on mount.
	const initialDefaultInputValue = untrack(() => {
		if (hasInputValue) {
			return defaultInputValue ?? '';
		}
		if (single) {
			return stringifyValueLabel(selectedValue);
		}
		return '';
	});

	const inputValueState = useControlled({
		controlled: () => inputValueProp,
		default: () => initialDefaultInputValue,
		name: 'Combobox',
		state: 'inputValue',
	});
	const inputValue = $derived(inputValueState.value);

	const openState = useControlled<boolean>({
		controlled: () => openProp,
		default: () => defaultOpen,
		name: 'Combobox',
		state: 'open',
	});
	const open = $derived(openState.value);

	const isGrouped = $derived(isGroupedItems(items));
	const query = $derived(!open && closeQuery !== null ? closeQuery : String(inputValue).trim());

	const selectedLabelString = $derived(single ? stringifyValueLabel(selectedValue) : '');

	const shouldBypassFiltering = $derived(
		single &&
			!queryChangedAfterOpen &&
			query !== '' &&
			selectedLabelString.length === query.length &&
			collatorFilter.contains(selectedLabelString, query),
	);

	const filterQuery = $derived(shouldBypassFiltering ? '' : (filterQueryProp ?? query));
	const shouldIgnoreExternalFiltering = $derived(
		hasItems &&
			hasFilteredItemsProp &&
			shouldBypassFiltering &&
			(!collection || collection.hasValue(selectedValue, isItemEqualToValue as never)),
	);

	const flatItems: readonly Item[] = $derived(
		items ? flattenLeafItems<Item>(items as readonly any[]) : EMPTY_ARRAY,
	);

	const filteredItems: Item[] | Group<Item>[] = $derived.by(() => {
		if (filteredItemsProp && !shouldIgnoreExternalFiltering) {
			return filteredItemsProp as Item[] | Group<Item>[];
		}

		if (!items) {
			return EMPTY_ARRAY as Item[];
		}

		if (isGrouped) {
			const groupedItems = items as readonly Group<Item>[];
			const resultingGroups: Group<Item>[] = [];
			let currentCount = 0;

			for (const group of groupedItems) {
				if (limit > -1 && currentCount >= limit) {
					break;
				}

				const remainingLimit = limit > -1 ? limit - currentCount : Infinity;
				const itemsToTake = filterQuery === '' ? group.items.slice(0, remainingLimit) : [];

				if (filterQuery !== '') {
					for (const item of group.items) {
						if (itemsToTake.length >= remainingLimit) {
							break;
						}
						if (filter(item, filterQuery, filterItemToString)) {
							itemsToTake.push(item);
						}
					}
				}

				if (itemsToTake.length > 0) {
					const newGroup = { ...group, items: itemsToTake };
					resultingGroups.push(newGroup);
					currentCount += itemsToTake.length;
				}
			}

			return resultingGroups;
		}

		if (filterQuery === '') {
			return limit > -1 ? flatItems.slice(0, limit) : (flatItems as Item[]);
		}

		const limitedItems: Item[] = [];
		for (const item of flatItems) {
			if (limit > -1 && limitedItems.length >= limit) {
				break;
			}
			if (filter(item, filterQuery, filterItemToString)) {
				limitedItems.push(item);
			}
		}

		return limitedItems;
	});

	/**
	 * The filtered items flattened across groups and projected to their selection values.
	 */
	const flatFilteredValues: any[] = $derived.by(() => {
		if (externalWindow && filteredItems === filteredItemsProp) {
			return externalWindow.values;
		}
		const flat = flattenLeafItems<Item>(filteredItems as readonly any[]);
		const toValue = itemToValue;
		return toValue ? flat.map((item) => toValue(item)) : (flat as any[]);
	});

	const store = untrack(() => {
		// An inline list open on the first render never gets a closed pass of the closed-state
		// sync effect below, and `items`-prop lists don't self-register their index the way
		// individually rendered `<Combobox.Item>`s do, so the selected item was never highlighted.
		// Seeding the index here lets list navigation highlight and scroll to the selection on
		// mount.
		let initialSelectedIndex: number | null = null;
		if (inlineProp && open && hasItems && selectionMode !== 'none') {
			initialSelectedIndex = findSelectionIndex(
				flatFilteredValues,
				selectedValue,
				isItemEqualToValue as StoreState['isItemEqualToValue'],
				multiple,
			);
		}

		return new ReactStore<StoreState, ComboboxStoreContext, typeof selectors>(
			{
				id,
				labelId: undefined,
				selectedValue,
				open,
				items: storeItems as readonly any[] | undefined,
				selectionMode,
				name,
				form,
				disabled,
				readOnly,
				required,
				grid,
				virtualized,
				openOnInputClick,
				itemToStringLabel,
				isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
				modal,
				autoHighlight: autoHighlightMode,
				submitOnItemClick,
				hasInputValue,
				mounted: false,
				forceMounted: false,
				transitionStatus: 'idle',
				inline: inlineProp,
				activeIndex: null,
				selectedIndex: initialSelectedIndex,
				popupProps: {},
				listProps: {},
				inputProps: {},
				triggerProps: {},
				itemRoot: {
					props: EMPTY_OBJECT,
					id,
					selectionMode,
					disabled,
					readOnly,
					isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
				},
				positionerElement: null,
				listElement: null,
				popupId: undefined,
				triggerElement: null,
				inputElement: null,
				inputGroupElement: null,
				popupSide: null,
				openMethod: null,
				inputInsidePopup: true,
				// Avoid duplicate names in the server HTML. Popup inputs aren't rendered
				// until after hydration, so the hidden input takes over then if needed.
				inputOwnsFormValue: selectionMode === 'none',
			},
			{
				// Placeholder callbacks replaced on first render
				onOpenChangeComplete: NOOP,
				setOpen: NOOP,
				setInputValue: NOOP,
				setSelectedValue: NOOP,
				setIndices: NOOP,
				handleSelection: NOOP,
				forceMount: NOOP,
				requestSubmit: NOOP,
				listRef,
				labelsRef,
				popupRef,
				emptyRef,
				inputRef,
				startDismissRef,
				endDismissRef,
				chipsContainerRef,
				clearRef,
				valuesRef,
				pointerDownItemRef,
				selectionEventRef,
			},
			selectors,
		);
	});

	const fieldRawValue = $derived(selectionMode === 'none' ? inputValue : selectedValue);
	const fieldStringValue = $derived.by(() => {
		if (selectionMode === 'none') {
			return fieldRawValue;
		}
		if (Array.isArray(selectedValue)) {
			return selectedValue.map((value) => stringifyAsValue(value, itemToStringValue));
		}
		return stringifyAsValue(selectedValue, itemToStringValue);
	});

	const activeIndex = $derived(store.useState('activeIndex'));
	const selectedIndex = $derived(store.useState('selectedIndex'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const listElement = $derived(store.useState('listElement'));
	const triggerElement = $derived(store.useState('triggerElement'));
	const inputElement = $derived(store.useState('inputElement'));
	const inputGroupElement = $derived(store.useState('inputGroupElement'));
	const inline = $derived(store.useState('inline'));
	const inputInsidePopup = $derived(store.useState('inputInsidePopup'));
	const inputOwnsFormValue = $derived(store.useState('inputOwnsFormValue'));
	const inputMatchesSelectedValue = $derived(
		single && !inputInsidePopup && inputValue === selectedLabelString,
	);

	// Svelte: the values React's stable callbacks close over, as of the last flush. Event handlers
	// that set state and then call another callback in the same tick read these, as React's do.
	const committed = untrack(() => ({
		open,
		closeQuery,
		queryChangedAfterOpen,
		query,
		inputValue,
		selectedValue,
		selectedLabelString,
		inputMatchesSelectedValue,
		inputInsidePopup,
		inline,
		flatFilteredValues,
	}));
	$effect.pre(() => {
		committed.open = open;
		committed.closeQuery = closeQuery;
		committed.queryChangedAfterOpen = queryChangedAfterOpen;
		committed.query = query;
		committed.inputValue = inputValue;
		committed.selectedValue = selectedValue;
		committed.selectedLabelString = selectedLabelString;
		committed.inputMatchesSelectedValue = inputMatchesSelectedValue;
		committed.inputInsidePopup = inputInsidePopup;
		committed.inline = inline;
		committed.flatFilteredValues = flatFilteredValues;
	});

	const interactionType = useOpenInteractionType(() => open);

	const controlRef = {
		get current() {
			return inputInsidePopup ? store.state.triggerElement : inputRef.current;
		},
	};

	function getStringifiedValueForForm() {
		return fieldStringValue;
	}

	useRegisterFieldControl(controlRef, () => ({
		id,
		value: fieldRawValue,
		getFormValueOverride: getStringifiedValueForForm,
		enabled: !disabled,
		name: nameProp,
	}));

	function forceMount() {
		if (items) {
			// Ensure typeahead works on a closed list.
			labelsRef.current = flatFilteredValues.map(stringifyValueLabel);
		} else {
			store.set('forceMounted', true);
		}
	}

	/**
	 * Emits `onItemHighlighted` for the item at `index`, or clears the highlight when `index` is `-1`
	 * (a no-op if nothing was highlighted). Keeps `lastHighlightRef` in sync with what was emitted.
	 */
	function emitHighlight(
		value: any,
		index: number,
		type: AriaCombobox.HighlightEventReason,
		event?: Event,
	) {
		if (index === -1) {
			if (lastHighlightRef.current === INITIAL_LAST_HIGHLIGHT) {
				return;
			}
			lastHighlightRef.current = INITIAL_LAST_HIGHLIGHT;
		} else {
			lastHighlightRef.current = { value, index };
		}

		onItemHighlightedProp?.(value, createGenericEventDetails(type, event, { index }));
	}

	function setIndices(options: {
		activeIndex?: number | null | undefined;
		selectedIndex?: number | null | undefined;
		type?: AriaCombobox.HighlightEventReason | undefined;
		event?: Event | undefined;
	}) {
		const update = {} as Pick<StoreState, 'activeIndex' | 'selectedIndex'>;

		if (options.activeIndex !== undefined) {
			update.activeIndex = options.activeIndex;
		}

		if (options.selectedIndex !== undefined) {
			update.selectedIndex = options.selectedIndex;
		}

		store.update(update);

		const activeIndexOption = options.activeIndex;
		if (activeIndexOption === undefined) {
			return;
		}

		const type: AriaCombobox.HighlightEventReason = options.type || REASONS.none;

		if (activeIndexOption === null) {
			emitHighlight(undefined, -1, type, options.event);
		} else {
			emitHighlight(valuesRef.current[activeIndexOption], activeIndexOption, type, options.event);
		}
	}

	function setInputValue(next: string, eventDetails: AriaCombobox.ChangeEventDetails) {
		onInputValueChange?.(next, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		// A canceled selection clear must not suppress close-completion cleanup.
		hadInputClearRef.current = eventDetails.reason === REASONS.inputClear;

		// If user is typing, ensure we don't auto-highlight on open due to a race
		// with the post-open effect that sets this flag.
		if (eventDetails.reason === REASONS.inputChange) {
			// A controlled popup may ignore a close request. Resuming input proves the popup
			// is remaining open, so release the query captured for an exit animation.
			if (committed.open && committed.closeQuery !== null) {
				closeQuery = null;
			}

			const event = eventDetails.event as Event;
			const inputType = (event as InputEvent).inputType;
			// Treat composition commits as typed input; autofill may omit `inputType` or
			// report `insertReplacementText`.
			const isTypedInput =
				event.type === 'compositionend' ||
				(inputType != null && inputType !== '' && inputType !== 'insertReplacementText');
			if (isTypedInput) {
				const hasQuery = next.trim() !== '';
				if (hasQuery) {
					queryChangedAfterOpen = true;
				}
				// Defer index updates until after the filtered items have been derived to ensure
				// `onItemHighlighted` receives the latest item.
				pendingQueryHighlightRef.current = { hasQuery };

				// Virtualized lists own their scroller. Reset regular lists directly so a stale
				// composite registry cannot select a reordered item and scrolling cannot escape
				// the popup.
				const list = store.state.listElement;
				if (!store.state.virtualized && list) {
					const popup = popupRef.current;
					for (const ancestor of getOverflowAncestors(list.firstElementChild ?? list)) {
						if (
							!isHTMLElement(ancestor) ||
							(popup ? !contains(popup, ancestor) : ancestor.getAttribute('role') === 'dialog')
						) {
							break;
						}

						if (isScrollableY(ancestor)) {
							ancestor.scrollTop = 0;
							break;
						}
					}
				}

				if (
					hasQuery &&
					autoHighlightMode &&
					store.state.activeIndex == null &&
					(committed.open || committed.inline)
				) {
					store.set('activeIndex', 0);
				}
			}
		} else if (
			eventDetails.reason === REASONS.inputClear &&
			next === '' &&
			store.state.inputInsidePopup
		) {
			// A programmatic clear of an active query (e.g. after selecting an item with the
			// input inside the popup): restore the highlight to the selected item.
			pendingQueryHighlightRef.current = { hasQuery: false, selection: true };
		}

		inputValueState.setValue(next);
		onInputValueCommit?.(next);
	}

	function handleInterruptedReopen(isInputChange: boolean) {
		const currentInputValue = committed.inputValue;
		// Preserve values supplied with the reopen rather than owned by the interrupted close.
		const clearsPendingInput =
			!isInputChange &&
			committed.inputInsidePopup &&
			!committed.inline &&
			currentInputValue !== '' &&
			(String(currentInputValue).trim() === committed.closeQuery ||
				currentInputValue === committed.selectedLabelString);

		// Keep the flag while a visible filter survives so the `items` sync cannot overwrite it.
		if (
			!isInputChange &&
			(clearsPendingInput || currentInputValue === '' || committed.inputMatchesSelectedValue)
		) {
			queryChangedAfterOpen = false;
		}

		closeQuery = null;

		if (clearsPendingInput) {
			// Cleanup clears omit the selection flag and reopening gesture.
			setInputValue('', createChangeEventDetails(REASONS.inputClear));
		}
	}

	let preventUnmountOnClose = $state(false);

	function setOpen(nextOpen: boolean, eventDetails: AriaCombobox.ChangeEventDetails) {
		if (committed.open === nextOpen) {
			return;
		}

		// If the `Empty` component is not used, the positioner or popup should be hidden
		// with CSS. In this case, allow the Escape key to bubble to close a parent popup
		// if there are no items to show.
		if (
			eventDetails.reason === REASONS.escapeKey &&
			hasItems &&
			committed.flatFilteredValues.length === 0 &&
			!emptyRef.current
		) {
			eventDetails.allowPropagation();
		}

		const openEventDetails = eventDetails as AriaCombobox.OpenChangeEventDetails;
		const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(openEventDetails);
		onOpenChange?.(nextOpen, openEventDetails);

		// A typed request must not highlight a later open: discard it when its own open is
		// rejected, or when any other open change goes through.
		if (
			pendingQueryHighlightRef.current?.hasQuery &&
			(eventDetails.reason === REASONS.inputChange) === eventDetails.isCanceled
		) {
			pendingQueryHighlightRef.current = null;
		}

		if (eventDetails.isCanceled) {
			return;
		}

		if (nextOpen && committed.closeQuery !== null) {
			// `ComboboxInput` calls `setInputValue` before `setOpen`, so on an input-change reopen
			// `inputValue` is still the pre-keystroke value and the typed filter always survives.
			handleInterruptedReopen(eventDetails.reason === REASONS.inputChange);
		}

		if (!nextOpen && committed.queryChangedAfterOpen) {
			const currentQuery = committed.query;
			if (single) {
				if (!committed.inline) {
					closeQuery = currentQuery;
				}
				// Avoid a flicker when closing the popup with an empty query.
				if (currentQuery === '') {
					queryChangedAfterOpen = false;
				}
			} else if (multiple) {
				if (!committed.inline) {
					// Freeze the current query so filtering remains stable while exiting.
					closeQuery = currentQuery;
				}

				if (committed.inputInsidePopup) {
					setIndices({ activeIndex: null });
				}

				// Clear the input immediately on close while retaining filtering via closeQuery for
				// exit animations if the input is outside the popup. When the input is inside the
				// popup, defer the clear until unmount so the filtered list doesn't flash to
				// unfiltered during the exit animation.
				if (!committed.inputInsidePopup || committed.inline) {
					setInputValue(
						'',
						createChangeEventDetails(REASONS.inputClear, eventDetails.event, undefined, {
							isItemPress: eventDetails.reason === REASONS.itemPress,
						}),
					);
				}
			}
		}

		if (!nextOpen) {
			preventUnmountOnClose = shouldPreventUnmountOnClose();
		}
		openState.setValue(nextOpen);

		if (
			!nextOpen &&
			committed.inputInsidePopup &&
			(eventDetails.reason === REASONS.focusOut || eventDetails.reason === REASONS.outsidePress)
		) {
			setTouched(true);
			setFocused(false);

			if (field.validationMode === 'onBlur') {
				const valueToValidate =
					selectionMode === 'none' ? committed.inputValue : committed.selectedValue;
				validation.commit(valueToValidate);
			}
		}
	}

	function setSelectedValue(nextValue: any, eventDetails: AriaCombobox.ChangeEventDetails) {
		onSelectedValueChange?.(nextValue, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		selectedValueState.setValue(nextValue);
		onSelectedValueCommit?.(nextValue);

		const shouldFillInput =
			(selectionMode === 'none' && popupRef.current && fillInputOnItemPress) ||
			(single && !store.state.inputInsidePopup);

		if (shouldFillInput) {
			setInputValue(
				stringifyValueLabel(nextValue),
				createChangeEventDetails(eventDetails.reason, eventDetails.event),
			);
		}
	}

	function handleSelection(event: MouseEvent | PointerEvent | KeyboardEvent, itemValue: any) {
		const targetEl = getTarget(event) as HTMLElement | null;
		const overrideEvent = selectionEventRef.current ?? event;
		selectionEventRef.current = null;
		const eventDetails = createChangeEventDetails(REASONS.itemPress, overrideEvent);

		// Let the link handle the click.
		const href = closest(targetEl, 'a')?.getAttribute('href');
		if (href) {
			if (href.startsWith('#')) {
				setOpen(false, eventDetails);
			}
			return;
		}

		const isEqual = isItemEqualToValue as StoreState['isItemEqualToValue'];

		if (multiple) {
			const currentSelectedValue = Array.isArray(committed.selectedValue)
				? committed.selectedValue
				: [];
			const isCurrentlySelected = selectedValueIncludes(currentSelectedValue, itemValue, isEqual);
			const nextValue = isCurrentlySelected
				? removeItem(currentSelectedValue, itemValue, isEqual)
				: [...currentSelectedValue, itemValue];

			setSelectedValue(nextValue, eventDetails);

			if (eventDetails.isCanceled) {
				return;
			}

			const wasFiltering = inputRef.current ? inputRef.current.value.trim() !== '' : false;
			if (!wasFiltering) {
				return;
			}

			if (store.state.inputInsidePopup) {
				setInputValue(
					'',
					createChangeEventDetails(REASONS.inputClear, eventDetails.event, undefined, {
						isItemPress: true,
					}),
				);
				// A newly selected item stays highlighted through the clear; a deselection
				// falls back to the standard selection anchor.
				const pendingHighlight = pendingQueryHighlightRef.current;
				if (pendingHighlight && !isCurrentlySelected) {
					pendingHighlight.toggledValue = itemValue;
				}
			} else {
				setOpen(false, eventDetails);
			}
		} else {
			setSelectedValue(itemValue, eventDetails);

			if (eventDetails.isCanceled) {
				return;
			}

			setOpen(false, eventDetails);
		}
	}

	function requestSubmit() {
		const formElement = validation.inputRef.current?.form ?? store.state.inputElement?.form;
		if (formElement && typeof formElement.requestSubmit === 'function') {
			formElement.requestSubmit();
		}
	}

	function handleUnmountCleanup() {
		onOpenChangeCompleteProp?.(false);
		queryChangedAfterOpen = false;
		closeQuery = null;

		if (selectionMode === 'none') {
			setIndices({ activeIndex: null, selectedIndex: null });
		} else {
			setIndices({ activeIndex: null });
		}

		// Multiple selection mode:
		// If the user typed a filter and didn't select in multiple mode, clear the input
		// after close completes to avoid mid-exit flicker and start fresh on next open.
		if (
			multiple &&
			inputRef.current &&
			inputRef.current.value !== '' &&
			!hadInputClearRef.current
		) {
			setInputValue('', createChangeEventDetails(REASONS.inputClear));
		}

		// Single selection mode:
		// - If input is rendered inside the popup, clear it so the next open is blank
		// - If input is outside the popup, sync it to the selected value
		if (single) {
			if (store.state.inputInsidePopup) {
				if (inputRef.current && inputRef.current.value !== '') {
					setInputValue('', createChangeEventDetails(REASONS.inputClear));
				}
			} else {
				const stringVal = stringifyValueLabel(selectedValue);
				if (inputRef.current && inputRef.current.value !== stringVal) {
					// If no selection was made, treat this as clearing the typed filter.
					const reason = stringVal === '' ? REASONS.inputClear : REASONS.none;
					setInputValue(stringVal, createChangeEventDetails(reason));
				}
			}
		}
	}

	// Support composing the Dialog component around an inline combobox.
	// `[role="dialog"]` is more interoperable than using a context, e.g. it can work
	// with third-party modal libraries, though the limitation is that the closest
	// `role=dialog` part must be the animated element.
	const resolvedPopupRef: { current: HTMLElement | null } = $derived.by(() => {
		if (inline && positionerElement) {
			return { current: closest(positionerElement, '[role="dialog"]') as HTMLElement | null };
		}
		return popupRef;
	});

	const unmountAfterClose = useUnmountAfterClose(() => ({
		open,
		ref: resolvedPopupRef,
		preventUnmountOnClose,
		setPreventUnmountOnClose(next) {
			preventUnmountOnClose = next;
		},
		onUnmount: handleUnmountCleanup,
	}));
	const handleUnmount = unmountAfterClose.forceUnmount;

	// `useImperativeHandle(actionsRef, …)`
	useIsoLayoutEffect(
		() => {
			if (!actionsRef) {
				return undefined;
			}
			actionsRef.current = {
				unmount: handleUnmount,
				close: () => setOpen(false, createChangeEventDetails(REASONS.imperativeAction)),
			};
			return () => {
				actionsRef.current = null;
			};
		},
		() => [actionsRef],
	);

	useIsoLayoutEffect(
		function syncSelectedIndex() {
			const closeQueryReleased = previousCloseQueryRef.current !== null && closeQuery === null;
			previousCloseQueryRef.current = closeQuery;

			// Closing indexes against the frozen filtered list. Reopening releases that query, so its
			// rendered coordinates must be synchronized again even though the popup is already open.
			if (open && (!closeQueryReleased || !hasItems)) {
				return;
			}

			// State-driven (not tied to the internal event path) so controlled closes
			// also clear a pointerdown that never received a matching item mouseup.
			if (!open) {
				pointerDownItemRef.current = null;
			}

			if (selectionMode === 'none') {
				return;
			}

			// Keep the selected index in the coordinates of the list that is actually rendered.
			const registry: readonly any[] = hasItems ? flatFilteredValues : valuesRef.current;

			setIndices({
				selectedIndex: findSelectionIndex(
					registry,
					selectedValue,
					isItemEqualToValue as StoreState['isItemEqualToValue'],
					multiple,
				),
			});
		},
		() => [
			open,
			closeQuery,
			selectedValue,
			selectionMode,
			multiple,
			hasItems,
			flatFilteredValues,
			isItemEqualToValue,
		],
	);

	useIsoLayoutEffect(
		() => {
			if (items) {
				valuesRef.current = flatFilteredValues;
				listRef.current.length = flatFilteredValues.length;
			}
		},
		() => [items, flatFilteredValues],
	);

	useIsoLayoutEffect(
		() => {
			// Controlled closes can bypass `setOpen`, and their exit animation may be interrupted.
			if (!open && pendingQueryHighlightRef.current?.hasQuery) {
				pendingQueryHighlightRef.current = null;
			}
		},
		() => [open],
	);

	useIsoLayoutEffect(
		() => {
			// A kept-mounted dialog hides its inline list on close. Discard query-clear restoration
			// before it can overwrite the cleared highlight or report an item from the unfiltered list.
			if (!open && inline && resolvedPopupRef.current) {
				pendingQueryHighlightRef.current = null;
				return;
			}

			const candidateItems =
				hasItems || hasFilteredItemsProp ? flatFilteredValues : valuesRef.current;
			const pendingHighlight = pendingQueryHighlightRef.current;
			if (pendingHighlight) {
				// A directly rendered list remains visible when the popup state is closed, while a
				// kept-mounted Positioner is hidden and should stay inert.
				const listIsNavigable = open || inline || store.state.positionerElement?.hidden === false;
				if (pendingHighlight.hasQuery) {
					const input = inputRef.current;
					// Keep the request while results or a controlled popup opening are pending,
					// but do not restore an inline highlight after focus has left the input.
					if (
						!autoHighlightMode ||
						String(inputValue).trim() === '' ||
						(inline &&
							autoHighlightMode !== 'always' &&
							(!input || activeElement(input.ownerDocument) !== input))
					) {
						pendingQueryHighlightRef.current = null;
					} else if (
						listIsNavigable &&
						// Individually rendered items register without re-running this effect, and their
						// registry has holes mid-reindex, so resolve their request immediately.
						(candidateItems[0] !== undefined || (!hasItems && !hasFilteredItemsProp))
					) {
						store.set('activeIndex', 0);
						pendingQueryHighlightRef.current = null;
					}
				} else if (String(inputValue).trim() === '') {
					// Only handle the clear once it has committed (a controlled input may reject it),
					// so a restore cannot fire while a query is still active.
					pendingQueryHighlightRef.current = null;
					if (listIsNavigable) {
						const clearedBySelection = pendingHighlight.selection;
						if (
							autoHighlightMode === 'always' &&
							!clearedBySelection &&
							store.state.selectionMode === 'none'
						) {
							// There is no selection to restore in Autocomplete. Keep the first-item reset
							// synchronous so list navigation sees it before a directly rendered list closes.
							store.set('activeIndex', 0);
						}

						const currentAutoHighlightMode = autoHighlightMode;
						const currentResolvedPopupRef = resolvedPopupRef;
						const currentHasItems = hasItems;
						const currentHasFilteredItemsProp = hasFilteredItemsProp;
						const currentFlatFilteredValues = flatFilteredValues;

						// Items re-mounted by the clear publish their composite indices in a follow-up
						// commit, so the item registries are mid-update here. Defer past the cascade.
						queueMicrotask(() => {
							if (
								(!store.state.open && (!store.state.inline || currentResolvedPopupRef.current)) ||
								(inputRef.current && inputRef.current.value.trim() !== '')
							) {
								return;
							}

							// Return the highlight to the selected item, the same anchor the popup uses
							// when it first opens.
							const currentSelectedValue = store.state.selectedValue;
							const isMultiple = store.state.selectionMode === 'multiple';
							const hasSelection =
								isMultiple && Array.isArray(currentSelectedValue)
									? currentSelectedValue.length > 0
									: store.state.selectionMode !== 'none' && currentSelectedValue != null;

							if (hasSelection) {
								const registry =
									currentHasItems || currentHasFilteredItemsProp
										? currentFlatFilteredValues
										: valuesRef.current;
								// A selection-driven clear keeps the just-selected item highlighted;
								// otherwise return to the open anchor. A selection that is no longer in
								// the list drops the highlight rather than leaving it on whichever item
								// now occupies that index.
								const toggledIndex = findItemIndex(
									registry,
									pendingHighlight.toggledValue,
									store.state.isItemEqualToValue,
								);
								store.set(
									'activeIndex',
									toggledIndex !== -1
										? toggledIndex
										: findSelectionIndex(
												registry,
												currentSelectedValue,
												store.state.isItemEqualToValue,
												isMultiple,
											),
								);
							} else if (clearedBySelection) {
								store.set('activeIndex', null);
							} else if (currentAutoHighlightMode === 'always') {
								store.set('activeIndex', 0);
							}
						});
					}
				}
			}

			if (!open && !inline) {
				return;
			}

			const storeActiveIndex = store.state.activeIndex;

			if (storeActiveIndex == null) {
				if (autoHighlightMode === 'always' && candidateItems.length > 0) {
					store.set('activeIndex', 0);
					return;
				}
				emitHighlight(undefined, -1, REASONS.none);
				return;
			}

			if (storeActiveIndex >= candidateItems.length) {
				emitHighlight(undefined, -1, REASONS.none);
				store.set('activeIndex', null);
				return;
			}

			const itemValue = candidateItems[storeActiveIndex];
			const previouslyHighlightedItemValue = lastHighlightRef.current.value;
			const isSameItem =
				previouslyHighlightedItemValue !== NO_ACTIVE_VALUE &&
				compareItemEquality(
					itemValue,
					previouslyHighlightedItemValue,
					store.state.isItemEqualToValue,
				);

			if (lastHighlightRef.current.index !== storeActiveIndex || !isSameItem) {
				emitHighlight(itemValue, storeActiveIndex, REASONS.none);
			}
		},
		() => [
			activeIndex,
			autoHighlightMode,
			hasFilteredItemsProp,
			hasItems,
			flatFilteredValues,
			inline,
			open,
			resolvedPopupRef,
			// Reruns the effect when the query changes without affecting the deps above, such as
			// clearing the input when no items are filtered out (individually rendered items).
			inputValue,
		],
	);

	useIsoLayoutEffect(
		() => {
			if (selectionMode === 'none') {
				setFilled(String(inputValue) !== '');
				return;
			}
			setFilled(
				multiple ? Array.isArray(selectedValue) && selectedValue.length > 0 : selectedValue != null,
			);
		},
		() => [setFilled, selectionMode, inputValue, selectedValue, multiple],
	);

	// Ensures that the active index is not set to 0 when the list is empty.
	// This avoids needing to press ArrowDown twice under certain conditions.
	useIsoLayoutEffect(
		() => {
			if (hasItems && autoHighlightMode && flatFilteredValues.length === 0) {
				setIndices({ activeIndex: null });
			}
		},
		() => [hasItems, autoHighlightMode, flatFilteredValues.length],
	);

	function handleQueryChanged() {
		if (
			open &&
			query !== '' &&
			query !== String(initialDefaultInputValue) &&
			!inputMatchesSelectedValue
		) {
			queryChangedAfterOpen = true;
		}
	}

	function handleOpenChanged() {
		// A controlled `open` prop can interrupt the close without calling `setOpen`.
		if (open && closeQuery !== null) {
			handleInterruptedReopen(false);
		}
	}

	// These sync triggers can run in the same flush while still seeing the pre-flush `inputValue`.
	// This flush-scoped flag prevents duplicate callbacks and resets so canceled writes can retry.
	let syncedSelectedLabel = false;

	function syncInputToSelectedLabel() {
		if (!syncedSelectedLabel && committed.inputValue !== selectedLabelString) {
			syncedSelectedLabel = true;
			queueMicrotask(() => {
				syncedSelectedLabel = false;
			});
			setInputValue(selectedLabelString, createChangeEventDetails(REASONS.none));
		}
	}

	function handleSelectedValueChanged() {
		if (selectionMode === 'none') {
			return;
		}

		clearErrors(name);
		setDirty(
			isSelectedValueDirty(
				selectedValue,
				field.validityData.initialValue,
				isItemEqualToValue as StoreState['isItemEqualToValue'],
			),
		);

		validation.change(selectedValue);

		if (single && !hasInputValue && !inputInsidePopup) {
			syncInputToSelectedLabel();
		}
	}

	// The label catches accessor changes while the items identity restores the selected label after
	// a one-step input clear followed by a data reload. The shared sync prevents duplicate writes
	// when both change in the same flush.
	function syncInputAfterItemsOrLabelChange() {
		if (single && !hasInputValue && !inputInsidePopup && !queryChangedAfterOpen) {
			syncInputToSelectedLabel();
		}
	}

	function handleInputValueChanged() {
		if (selectionMode !== 'none') {
			return;
		}

		clearErrors(name);
		setDirty(inputValue !== field.validityData.initialValue);

		validation.change(inputValue);
	}

	useValueChanged(() => query, handleQueryChanged);
	useValueChanged(() => open, handleOpenChanged);
	useValueChanged(() => selectedValue, handleSelectedValueChanged);
	useValueChanged(() => selectedLabelString, syncInputAfterItemsOrLabelChange);
	useValueChanged(() => items, syncInputAfterItemsOrLabelChange);
	useValueChanged(() => inputValue, handleInputValueChanged);

	// Svelte: stands in for React's event bubbling through portals (see reactTreeScope.ts).
	provideReactTreeScope();

	const floatingRootContext = useFloatingRootContext(
		() => ({
			open: inline ? true : open,
			onOpenChange: setOpen as (open: boolean, details: AriaCombobox.ChangeEventDetails) => void,
			elements: {
				reference: inputInsidePopup ? triggerElement : inputElement,
				floating: positionerElement,
			},
		}),
		`${uid}-floating`,
	);

	const ariaHasPopup = $derived(grid ? 'grid' : 'listbox');
	// An inline list isn't gated on `open`: it renders for as long as it's in the tree, so the
	// combobox is permanently expanded even while the internal open state is `false`.
	const expanded = $derived(open || inline);
	const ariaExpanded = $derived(expanded ? 'true' : 'false');

	const role: ElementProps = $derived.by(() => {
		const isPlainInput = inputElement?.tagName === 'INPUT';
		// During SSR and initial hydration, the input ref is not available yet.
		// Assume an input-like control so combobox ARIA attributes are present.
		const shouldTreatAsInput = inputElement == null || isPlainInput;
		// A non-input control only takes on combobox semantics while the list is exposed, which for
		// an inline list is the whole time.
		const shouldApplyAria = shouldTreatAsInput || expanded;

		const reference: HTMLProps = shouldTreatAsInput
			? {
					autocomplete: 'off',
					spellcheck: 'false',
					autocorrect: 'off',
					autocapitalize: 'none',
				}
			: {};

		if (shouldApplyAria) {
			reference.role = 'combobox';
			reference['aria-expanded'] = ariaExpanded;
			reference['aria-haspopup'] = ariaHasPopup;
			reference['aria-controls'] = expanded ? listElement?.id : undefined;
			// `readOnly` accepts no input, so no completion of any kind is offered.
			reference['aria-autocomplete'] = readOnly ? 'none' : autoComplete;
		}

		return {
			reference,
			floating: { role: 'presentation' },
		};
	});

	// `readOnly` locks the value, not the interaction: the popup opens and can be browsed.
	// Value changes stay blocked in `ComboboxItem`, `ComboboxInput`'s keydown, `ComboboxTrigger`'s
	// typeahead, the clear/remove parts, and the hidden input's autofill handler.
	const click = useClick(floatingRootContext, () => ({
		enabled: !disabled && openOnInputClick,
		event: 'mousedown-only',
		toggle: false,
		// Apply a small delay for touch to let mobile viewport/keyboard positioning settle.
		// This avoids top-bottom flip flickers if the preferred position is "top" when first tapping.
		touchOpenDelay: inputInsidePopup ? 0 : 100,
		reason: REASONS.inputPress,
	}));

	const dismiss = useDismiss(floatingRootContext, () => ({
		enabled: !disabled && !inline,
		outsidePressEvent: {
			mouse: 'sloppy',
			// The visual viewport (affected by the mobile software keyboard) can be
			// somewhat small. The user may want to scroll the screen to see more of
			// the popup.
			touch: 'intentional',
		},
		// Without a popup, let the Escape key bubble the event up to other popups' handlers.
		bubbles: inline ? true : undefined,
		outsidePress(event) {
			const target = getTarget(event) as Element | null;
			return (
				!contains(triggerElement, target) &&
				!contains(clearRef.current, target) &&
				!contains(chipsContainerRef.current, target) &&
				!contains(inputGroupElement, target)
			);
		},
	}));

	const listNavigation = useListNavigation(floatingRootContext, () => ({
		enabled: !disabled,
		id,
		listRef,
		activeIndex,
		selectedIndex,
		virtual: true,
		loopFocus,
		allowEscape: loopFocus && !autoHighlightMode,
		focusItemOnOpen:
			queryChangedAfterOpen || (selectionMode === 'none' && !autoHighlightMode) ? false : 'auto',
		focusItemOnHover: highlightItemOnHover,
		resetOnPointerLeave: !keepHighlight,
		orientation: grid ? 'horizontal' : undefined,
		rtl: direction() === 'rtl',
		disabledIndices: EMPTY_ARRAY,
		grid: grid ? gridNavigation : undefined,
		onNavigate(nextActiveIndex, event) {
			// Ignore automatic navigation while closed, including selected-index sync for inline lists.
			// Inline lists remain navigable while `open` is false, so still allow resets (clearing the
			// highlight when an unbound inline list unmounts, e.g. in a closed dialog).
			if (
				(!event && !open && !(inline && nextActiveIndex === null)) ||
				unmountAfterClose.transitionStatus === 'ending'
			) {
				return;
			}

			setIndices({
				activeIndex: nextActiveIndex,
				type: getHighlightReason(event),
				event,
			});
		},
	}));

	const inputProps = $derived(
		mergeProps(
			listNavigation.reference,
			{
				onkeydown(event: BaseUIEvent<KeyboardEvent>) {
					// In grid mode the navigation hook treats ArrowLeft/ArrowRight as horizontal
					// grid movement. When the input has focus and no item is highlighted the user
					// is still editing the query, so let the input keep its native caret behavior.
					if (
						grid &&
						store.state.activeIndex == null &&
						(event.key === 'ArrowLeft' || event.key === 'ArrowRight')
					) {
						event.preventBaseUIHandler();
					}
				},
			},
			dismiss.reference,
			click.reference,
			role.reference,
		),
	);

	const popupProps = $derived(mergeProps(FOCUSABLE_POPUP_PROPS, dismiss.floating));

	const listProps = $derived(mergeProps(listNavigation.floating, role.floating));

	const itemRoot = $derived.by(() => {
		const listNavigationItemProps = listNavigation.item as HTMLProps | undefined;
		return {
			// Combobox keeps focus on the input; item focus would incorrectly sync
			// list navigation state from DOM focus.
			props: listNavigationItemProps
				? { ...listNavigationItemProps, onfocusin: undefined }
				: (EMPTY_OBJECT as HTMLProps),
			id,
			selectionMode,
			disabled,
			readOnly,
			isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
		};
	});

	store.useContextCallback('setOpen', () => setOpen);
	store.useContextCallback('setInputValue', () => setInputValue);
	store.useContextCallback('setSelectedValue', () => setSelectedValue);
	store.useContextCallback('setIndices', () => setIndices);
	store.useContextCallback('handleSelection', () => handleSelection);
	store.useContextCallback('forceMount', () => forceMount);
	store.useContextCallback('requestSubmit', () => requestSubmit);
	store.useContextCallback('onOpenChangeComplete', () => onOpenChangeCompleteProp);

	// The prop bags must be in the store before the parts render. The sync effect below writes
	// after the parts have initialized.
	untrack(() => {
		store.update({
			inline: inlineProp,
			popupProps,
			listProps,
			inputProps,
			triggerProps: interactionType.triggerProps,
			itemRoot,
		});
	});

	const syncedValues = $derived({
		id,
		selectedValue,
		open,
		mounted: unmountAfterClose.mounted,
		transitionStatus: unmountAfterClose.transitionStatus,
		items: storeItems as readonly any[] | undefined,
		inline: inlineProp,
		popupProps,
		listProps,
		inputProps,
		triggerProps: interactionType.triggerProps,
		itemRoot,
		openMethod: interactionType.openMethod,
		selectionMode,
		name,
		form,
		disabled,
		readOnly,
		required,
		grid,
		virtualized,
		openOnInputClick,
		itemToStringLabel,
		modal,
		autoHighlight: autoHighlightMode,
		isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
		submitOnItemClick,
		hasInputValue,
	});

	useIsoLayoutEffect(
		() => {
			// `inputOwnsFormValue` is derived here rather than during render because `ComboboxInput`
			// writes `inputInsidePopup` when it mounts, and it has to land in this same `update` so
			// subscribers never observe an intermediate snapshot.
			store.update({
				...syncedValues,
				inputOwnsFormValue:
					selectionMode === 'none' && (inlineProp || !store.state.inputInsidePopup),
			});
		},
		() => Object.values(syncedValues),
	);

	setComboboxRootContext(store);
	setComboboxFloatingContext(floatingRootContext);
	setComboboxHasItemsContext({
		get current() {
			return hasItems;
		},
	});
	setComboboxDerivedItemsContext({
		get query() {
			return query;
		},
		get hasItems() {
			return hasItems;
		},
		get filteredItems() {
			return filteredItems as any[];
		},
		get flatFilteredValues() {
			return flatFilteredValues;
		},
	});
	setComboboxInputValueContext({
		get current() {
			return inputValue;
		},
	});

	const serializedValue = $derived.by(() => {
		if (Array.isArray(fieldRawValue)) {
			return '';
		}
		return stringifyAsValue(fieldRawValue, itemToStringValue);
	});

	const hasMultipleSelection = $derived(
		multiple && Array.isArray(selectedValue) && selectedValue.length > 0,
	);
	const hiddenInputName = $derived(
		multiple || (selectionMode === 'none' && inputOwnsFormValue) ? undefined : name,
	);

	const hiddenInputValues = $derived.by(() => {
		if (!multiple || !Array.isArray(selectedValue) || !name) {
			return null;
		}

		return selectedValue.map((value: any) => stringifyAsValue(value, itemToStringValue));
	});

	const hiddenInputProps = $derived(
		validation.getValidationProps(disabled, {
			// Move focus when the hidden input is focused.
			onfocus() {
				if (inputInsidePopup) {
					triggerElement?.focus();
					return;
				}

				(inputRef.current || triggerElement)?.focus();
			},
			// Handle browser autofill.
			oninput(event: Event) {
				const input = event.currentTarget as HTMLInputElement;
				try {
					if (event.defaultPrevented || disabled || readOnly) {
						return;
					}

					const nextValue = input.value;
					const nextValueLower = nextValue.toLowerCase();
					const details = createChangeEventDetails(REASONS.none, event);

					const findSerializedMatchIndex = () =>
						valuesRef.current.findIndex(
							(candidate) =>
								stringifyAsValue(candidate, itemToStringValue).toLowerCase() === nextValueLower ||
								stringifyValueLabel(candidate).toLowerCase() === nextValueLower,
						);

					const handleChange = () => {
						// Browser autofill only writes a single scalar value.
						if (multiple) {
							return;
						}

						if (selectionMode === 'none') {
							setInputValue(nextValue, details);
							return;
						}

						// Preserve the original serialized matching, then fall back to rendered text,
						// which browsers can autofill for primitive values like
						// `value="US">United States`.
						let matchingIndex = findSerializedMatchIndex();

						if (matchingIndex === -1) {
							matchingIndex = valuesRef.current.findIndex((_, index) => {
								const renderedLabel = labelsRef.current[index];
								return renderedLabel != null && renderedLabel.toLowerCase() === nextValueLower;
							});
						}

						const matchingValue =
							matchingIndex === -1 ? undefined : valuesRef.current[matchingIndex];
						if (matchingValue != null) {
							// `setSelectedValue` may be canceled by `onValueChange`; rely on
							// `useValueChanged` to mark the field dirty and run validation only
							// when the value actually changes.
							setSelectedValue(matchingValue, details);
						}
					};

					// Only single-selection autofill matches against the registered values/labels.
					// `multiple` ignores autofill and `none` just writes the input value, so avoid the
					// sticky `forceMounted` mount (which never resets) for those modes.
					if (single) {
						forceMount();
						if (items && findSerializedMatchIndex() === -1) {
							// `forceMount` only refreshes the derived labels for the `items` prop. When
							// serialized matching misses, also mount the list so rendered labels (which can
							// differ from the serialized values) are registered for autofill matching.
							store.set('forceMounted', true);
						}
					}
					queueMicrotask(handleChange);
				} finally {
					// Svelte: put the text back as React's controlled input does. A matched autofill
					// value re-renders it.
					if (input.value !== serializedValue) {
						input.value = serializedValue;
					}
				}
			},
		}),
	);

	function attachHiddenInput(node: HTMLInputElement) {
		validation.inputRef.current = node;
		inputRefProp = node;
		return () => {
			if (validation.inputRef.current === node) {
				validation.inputRef.current = null;
			}
			if (inputRefProp === node) {
				inputRefProp = null;
			}
		};
	}
</script>

{@render children?.()}
<input
	{...hiddenInputProps}
	{@attach attachHiddenInput}
	id={id && hiddenInputName == null ? `${id}-hidden-input` : undefined}
	{form}
	name={hiddenInputName}
	autocomplete={formAutoComplete as never}
	{disabled}
	required={required && !hasMultipleSelection}
	readonly={readOnly}
	value={serializedValue}
	style={styleToString(hiddenInputName ? visuallyHiddenInput : visuallyHidden)}
	tabindex={-1}
	aria-hidden="true"
/>
{#if hiddenInputValues}
	<!-- PORT: React keys these by the serialized value and only warns on a duplicate. A keyed
	     each block throws on one, and two values can serialize alike, so these are keyed by
	     position. -->
	{#each hiddenInputValues as hiddenValue, index (index)}
		<input type="hidden" {form} {name} value={hiddenValue} {disabled} />
	{/each}
{/if}
