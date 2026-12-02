// Svelte port of packages/react/src/filter-dropdown/item/useFilterDropdownItem.ts @ v1.9.0
// Parameters come through a getter; the result is getter-backed. Call during component init.
// PORT: a children snippet is opaque, so a filtered-out item matches the text it last rendered
// (or its `label`). Base UI also reads the text of React children it never rendered.
import { untrack } from 'svelte';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import {
	useFilterDropdownGroupContext,
	useFilterDropdownItemContext,
	type FilterDropdownItemContext,
} from './FilterDropdownRootContext.svelte.js';
import { DETACHED_OWNER, selectors } from './store.js';

export interface UseFilterDropdownItemParameters {
	/** A text representation of the item used for filtering. Falls back to the rendered text. */
	label?: string | undefined;
	/** Keeps the nearest group visible while this filtered-out item must remain mounted. */
	retainGroup?: boolean | undefined;
	/**
	 * The dropdown that owns this item, when it isn't the nearest one. A filterable submenu's
	 * trigger sits inside its own submenu's root but belongs to the enclosing list.
	 */
	context?: FilterDropdownItemContext | null | undefined;
}

export interface UseFilterDropdownItemReturnValue {
	/** Whether the item matches the current query and should render. */
	readonly visible: boolean;
	/** Ref for the rendered element, used to read its text when no `label` is given. */
	ref: { current: HTMLElement | null };
}

/**
 * Registers an item with the enclosing filter root and reports whether the query keeps it.
 *
 * The item renders once before it is registered so its rendered text can be read and cached: a
 * popup can open with a query that already excludes the item, and a hidden item has no text left
 * to match against.
 */
export function useFilterDropdownItem(
	getParams: () => UseFilterDropdownItemParameters,
): UseFilterDropdownItemReturnValue {
	const params = $derived(getParams());
	const label = $derived(params.label);
	const retainGroup = $derived(params.retainGroup ?? false);

	const hasExplicitContext = untrack(() => params.context !== undefined);
	const nearestContext = useFilterDropdownItemContext(hasExplicitContext);
	const groupContext = useFilterDropdownGroupContext();

	const owner = $derived(params.context === undefined ? nearestContext : params.context);
	const registerItem = $derived((owner ?? DETACHED_OWNER).registerItem);
	const store = $derived((owner ?? DETACHED_OWNER).store);
	const registerGroupItem = groupContext?.registerItem;

	const itemId = Symbol('filter-dropdown-item');
	const ref: { current: HTMLElement | null } = { current: null };
	let registeredText: string | undefined;

	const matched = $derived(store.use(selectors.isItemVisible, itemId));

	// An initial item is visible before registration (`visibleItemIds` is null), so start
	// registered and skip the mount re-render. A late item under an active filter starts
	// unregistered and renders once so its DOM text can be captured.
	let registered = $state(untrack(() => matched));

	function resolveText() {
		if (label != null) {
			return label;
		}
		if (ref.current !== null) {
			return ref.current.textContent ?? '';
		}
		return registeredText;
	}

	useIsoLayoutEffect(
		() => {
			const text = resolveText();
			if (text) {
				registeredText = text;
			}
			const currentLabel = label;
			const unregister = registerItem(itemId, {
				getText() {
					// A mounted item reports what it renders now, even nothing, since a descendant can
					// change its text without the item re-rendering. A filtered-out item falls back to
					// the cached text.
					if (currentLabel == null && ref.current) {
						registeredText = ref.current.textContent ?? '';
					}
					return currentLabel ?? registeredText;
				},
			});
			registered = true;
			return unregister;
		},
		() => [registerItem, label],
	);

	useIsoLayoutEffect(
		() => registerGroupItem?.(itemId, retainGroup),
		() => [retainGroup],
	);

	return {
		get visible() {
			return !registered || matched;
		},
		ref,
	};
}
