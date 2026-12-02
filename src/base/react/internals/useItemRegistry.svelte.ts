// Svelte port of packages/react/src/internals/useItemRegistry.ts @ v1.9.0
// Svelte batches state writes until the next flush, so each registration bumps the version and
// the snapshot is rebuilt once when read. Call during component init.
import { untrack } from 'svelte';

type RegisterItem<Key, Item> = (key: Key, item: Item) => () => void;

/**
 * Collects item registrations into one immutable snapshot per flush. Also returns the live
 * registry for reads that must include registrations whose snapshot hasn't been read yet.
 */
export function useItemRegistry<Key, Item>(): ItemRegistry<Key, Item> {
	const itemRegistry = new Map<Key, Item>();
	let registryVersion = $state(0);

	function scheduleRegistryUpdate() {
		untrack(() => {
			registryVersion += 1;
		});
	}

	function registerItem(key: Key, item: Item) {
		itemRegistry.set(key, item);
		scheduleRegistryUpdate();

		return () => {
			itemRegistry.delete(key);
			scheduleRegistryUpdate();
		};
	}

	const registeredItems = $derived.by(() => {
		void registryVersion;
		return new Map(itemRegistry) as ReadonlyMap<Key, Item>;
	});

	return {
		get items() {
			return registeredItems;
		},
		registerItem,
		liveItems: itemRegistry,
	};
}

export interface ItemRegistry<Key, Item> {
	/** The snapshot of the registrations so far. Reactive. */
	readonly items: ReadonlyMap<Key, Item>;
	registerItem: RegisterItem<Key, Item>;
	/** The registry itself, including registrations whose snapshot hasn't been read yet. */
	liveItems: ReadonlyMap<Key, Item>;
}
