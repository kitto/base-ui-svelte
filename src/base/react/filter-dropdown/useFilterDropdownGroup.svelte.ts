// Svelte port of packages/react/src/filter-dropdown/group/useFilterDropdownGroup.ts @ v1.9.0
// Returns a getter-backed result and provides the group context. Call during component init.
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useItemRegistry } from '../internals/useItemRegistry.svelte.js';
import {
	setFilterDropdownGroupContext,
	useFilterDropdownGroupContext,
	useFilterDropdownItemContext,
} from './FilterDropdownRootContext.svelte.js';
import type { State as StoreState } from './store.js';

function isGroupHidden(state: StoreState, items: ReadonlyMap<symbol, boolean>) {
	// A group with no members hasn't been filtered out, it hasn't registered yet.
	if (state.visibleItemIds === null || items.size === 0) {
		return false;
	}
	for (const [id, retained] of items) {
		if (retained || state.visibleItemIds.has(id)) {
			return false;
		}
	}
	return true;
}

/**
 * Tracks which items belong to a group and hides the group once none of them match. Provides the
 * group context to the group's children.
 */
export function useFilterDropdownGroup(): { readonly hidden: boolean } {
	const { store } = useFilterDropdownItemContext();
	const parentContext = useFilterDropdownGroupContext();

	const registry = useItemRegistry<symbol, boolean>();
	const hidden = $derived(store.use(isGroupHidden, registry.items));

	// A nested container collects its own items, so the enclosing one only ever sees this
	// registration. Report visibility upward or a group of groups would look empty.
	const groupId = Symbol('filter-dropdown-group');
	const registerInParent = parentContext?.registerItem;

	useIsoLayoutEffect(
		() => registerInParent?.(groupId, !hidden),
		() => [hidden],
	);

	setFilterDropdownGroupContext({ registerItem: registry.registerItem });

	return {
		get hidden() {
			return hidden;
		},
	};
}
