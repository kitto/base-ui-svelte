// Svelte port of packages/react/src/combobox/collection/GroupCollectionContext.tsx @ v1.9.0
// Svelte: `items` is a getter. The provider component becomes `setGroupCollectionContext`, and
// `items` is `null` where React renders no provider (a group without `items`).
import { getContext, setContext } from 'svelte';

interface GroupCollectionContext {
	readonly items: readonly any[] | null;
}

const GroupCollectionContextKey = Symbol('GroupCollectionContext');

export function setGroupCollectionContext(value: GroupCollectionContext | null) {
	setContext(GroupCollectionContextKey, value);
}

export function useGroupCollectionContext() {
	return getContext<GroupCollectionContext | null | undefined>(GroupCollectionContextKey) ?? null;
}
