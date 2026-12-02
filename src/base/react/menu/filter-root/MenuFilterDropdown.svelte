<!--
	Svelte port of packages/react/src/menu/filter-root/MenuFilterDropdown.tsx @ v1.9.0
	Reads the menu store, which is only available below the menu root, and hands the filter engine
	the list the menu navigates and the command that moves its highlight. The query is owned here;
	the menu root keeps sole ownership of the open state.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useControlled } from '../../../utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
	import { isVirtualPointerEvent } from '../../floating-ui-react/utils/event.js';
	import FilterDropdownRoot from '../../filter-dropdown/FilterDropdownRoot.svelte';
	import { useFilterDropdownCloseQuery } from '../../filter-dropdown/useFilterDropdownCloseQuery.svelte.js';
	import type {
		FilterDropdownFilter,
		FilterDropdownRootChangeEventDetails,
	} from '../../filter-dropdown/FilterDropdownRootContext.svelte.js';
	import { useMenuRootContext } from '../root/MenuRootContext.svelte.js';
	import { REASONS } from '../../internals/reasons.js';
	import type { BaseUIEvent } from '../../../../internal/merge-props.js';
	import { MENU_FILTER_IMPL, setMenuFilterImplContext } from './MenuFilterContext.svelte.js';
	import { useMenuFilterKeyDown } from './useMenuFilterKeyDown.svelte.js';

	interface Props {
		value: string | undefined;
		defaultValue: string | undefined;
		onValueChange:
			| ((value: string, eventDetails: FilterDropdownRootChangeEventDetails) => void)
			| undefined;
		/** Writes an accepted query back to a bound `value`. */
		onValueCommit?: ((value: string) => void) | undefined;
		filter: FilterDropdownFilter | null | undefined;
		autoHighlight: boolean | 'always';
		locale: Intl.LocalesArgument | undefined;
		children?: Snippet | undefined;
	}

	let {
		value: valueProp,
		defaultValue = '',
		onValueChange,
		onValueCommit,
		filter,
		autoHighlight,
		locale,
		children,
	}: Props = $props();

	const { store } = useMenuRootContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const keyboardOpen = $derived(store.useState('keyboardOpen'));
	const activeTriggerId = $derived(store.useState('activeTriggerId'));
	const activeTriggerElement = $derived(store.useState('activeTriggerElement'));
	const disabled = $derived(store.useState('disabled'));

	const valueState = useControlled({
		controlled: () => valueProp,
		default: () => defaultValue,
		name: 'MenuFilterProvider',
		state: 'value',
	});
	const value = $derived(valueState.value);

	function handleValueChange(
		nextValue: string,
		eventDetails: FilterDropdownRootChangeEventDetails,
	) {
		onValueChange?.(nextValue, eventDetails);
		if (!eventDetails.isCanceled) {
			valueState.setValue(nextValue);
			onValueCommit?.(nextValue);
		}
	}

	function getActiveIndex() {
		return store.state.activeIndex;
	}

	function setActiveIndex(index: number | null) {
		store.setActiveIndex(index, REASONS.none);
	}

	const query = useFilterDropdownCloseQuery(() => ({
		open,
		mounted,
		value,
		onValueChange: handleValueChange,
	}));

	// The props a filterable menu adds to its triggers: dialog semantics, screen reader press
	// tracking, and a relay of list navigation typed on the trigger to the input, since the input
	// holds real focus while the popup is open.
	const isInMenubar = useMenubarContext(true) != null;
	const handleInputKeyDown = useMenuFilterKeyDown(() => value !== '');

	const filterTriggerProps = {
		'aria-haspopup': 'dialog',
		onpointerdown(event: PointerEvent) {
			store.context.virtualPress = isVirtualPointerEvent(event);
		},
		onkeydown(event: BaseUIEvent<KeyboardEvent>) {
			const focusOwner = store.context.virtualFocusRef?.current;
			if (!store.select('open') || !focusOwner || isInMenubar) {
				return;
			}

			if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
				focusOwner.focus({ preventScroll: true });
				handleInputKeyDown(event);
				event.preventDefault();
				event.preventBaseUIHandler();
			} else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
				// Cross-axis keys drive submenu open/close, which the trigger must not relay.
				event.preventBaseUIHandler();
			} else if (isTypeaheadKey(event)) {
				focusOwner.focus({ preventScroll: true });
			}
		},
	};

	// Seeded before the triggers render, so they don't render twice in the first update.
	store.set('filterTriggerProps', filterTriggerProps);

	// Only `setOpen` records a keyboard open, so a controlled close that bypasses it must not leave
	// the next programmatic open looking like one.
	useIsoLayoutEffect(
		() => {
			if (!open) {
				store.set('keyboardOpen', false);
			}
		},
		() => [open],
	);

	// Trust the rendered element's id once it exists: an explicitly empty id must not fall back to a
	// registered id that no element carries.
	const triggerId = $derived(
		activeTriggerElement ? activeTriggerElement.id || null : activeTriggerId,
	);

	setMenuFilterImplContext(MENU_FILTER_IMPL);

	function isTypeaheadKey(event: KeyboardEvent) {
		return (
			event.key.length === 1 &&
			event.key !== ' ' &&
			!event.ctrlKey &&
			!event.metaKey &&
			!event.altKey
		);
	}
</script>

<FilterDropdownRoot
	{filter}
	{autoHighlight}
	{locale}
	{open}
	openedByKeyboard={keyboardOpen}
	{disabled}
	{value}
	query={query()}
	onValueChange={handleValueChange}
	{triggerId}
	listRef={store.context.itemDomElements}
	{getActiveIndex}
	{setActiveIndex}
	focusOwnerRef={store.context.virtualFocusRef}
>
	{@render children?.()}
</FilterDropdownRoot>
