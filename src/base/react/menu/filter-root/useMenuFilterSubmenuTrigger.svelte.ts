// Svelte port of packages/react/src/menu/filter-root/useMenuFilterSubmenuTrigger.ts @ v1.9.0
// Parameters come through a getter; the result is getter-backed. Call during component init.
import { untrack } from 'svelte';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { useEnhancedClickHandler } from '../../../utils/useEnhancedClickHandler.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import { isVirtualPointerEvent } from '../../floating-ui-react/utils/event.js';
import { useFilterDropdownItem } from '../../filter-dropdown/useFilterDropdownItem.svelte.js';
import { useFilterContextForList } from '../../filter-dropdown/FilterDropdownRootContext.svelte.js';
import type { BaseUIEvent } from '../../../../internal/merge-props.js';
import { useMenuRootContext } from '../root/MenuRootContext.svelte.js';
import type { MenuFilterItemParams, MenuFilterItemResult } from './MenuFilterContext.svelte.js';

/**
 * Registers a submenu trigger with the parent menu's filter and adapts it to a filterable
 * submenu: the trigger lives inside its own submenu root, but it is an item of the parent list.
 */
export function useMenuFilterSubmenuTrigger(
	getParams: () => MenuFilterItemParams,
): MenuFilterItemResult {
	// `virtualFocus` is set only by a filterable submenu root, so it tells this trigger whether the
	// submenu it opens renders a `role="dialog"` popup or a plain `role="menu"` one.
	const rootContext = useMenuRootContext();
	const { store } = rootContext;

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));

	// The submenu root's provider shadows the enclosing one, but the trigger belongs to the list
	// it opens from, which is the parent menu's. The parent is fixed for a mounted trigger.
	const parent = untrack(() => store.state.parent);
	const parentListRef = parent.type === 'menu' ? parent.store.context.itemDomElements : null;
	const parentContext = useFilterContextForList(parentListRef);

	const item = useFilterDropdownItem(() => ({
		label: getParams().label,
		context: parentContext,
		retainGroup: mounted,
	}));

	// Filtering the trigger out unmounts it, leaving its submenu open with no anchor.
	useIsoLayoutEffect(
		() => {
			if (item.visible || !open) {
				return;
			}
			store.setOpen(false, createChangeEventDetails(REASONS.none));
		},
		() => [item.visible, open],
	);

	const clickProps = useEnhancedClickHandler((event, interactionType) => {
		if (
			event.type === 'click' &&
			store.select('open') &&
			(interactionType === 'keyboard' ||
				(interactionType === 'mouse' &&
					store.select('lastOpenChangeReason') === REASONS.triggerPress))
		) {
			store.context.virtualFocusRef?.current?.focus({ preventScroll: true });
		}
	});

	const props = $derived({
		// Omitted rather than `undefined`, which would clear the `'menu'` the root puts on every
		// trigger.
		...(rootContext.virtualFocus ? { 'aria-haspopup': 'dialog' as const } : undefined),
		...clickProps,
		onpointerdown(event: PointerEvent) {
			clickProps.onpointerdown(event);
			store.context.virtualPress = isVirtualPointerEvent(event);
		},
		onfocusin(event: BaseUIEvent<FocusEvent>) {
			// A plain parent menu moves DOM focus to whichever item the pointer crosses. While this
			// trigger's submenu is open and its input held focus, hand focus straight back so
			// crossing the trigger doesn't interrupt typing.
			const focusOwner = store.context.virtualFocusRef?.current;
			if (focusOwner && store.select('open') && event.relatedTarget === focusOwner) {
				event.preventBaseUIHandler();
				focusOwner.focus({ preventScroll: true });
			}
		},
	});

	if (parentContext === null) {
		// A plain parent menu roves DOM focus across its items and never filters them.
		return {
			visible: true,
			ref: null,
			get props() {
				return props;
			},
		};
	}

	return {
		get visible() {
			return item.visible || mounted;
		},
		ref: item.ref,
		get props() {
			return props;
		},
	};
}
