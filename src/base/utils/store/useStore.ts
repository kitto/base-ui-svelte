// Svelte port of packages/utils/src/store/useStore.ts @ v1.9.0
// Store state is a `$state.raw`, so a plain read is reactive inside a template, `$derived` or
// `$effect`. React needs useSyncExternalStore for this; Svelte does not.
import type { ReadonlyStore } from './Store.svelte.js';

export function useStore<State, Value, Args extends unknown[]>(
	store: ReadonlyStore<State>,
	selector: (state: State, ...args: Args) => Value,
	...args: Args
): Value {
	return selector(store.state, ...args);
}
