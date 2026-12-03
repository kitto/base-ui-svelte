// Ported from mui/base-ui packages/utils/src/store/Store.ts and ReactStore.ts @ v1.9.0
//
// Svelte: `state` lives in `$state.raw`, so reading `store.state` (or `select()`) inside a
// template, `$derived` or `$effect` is reactive. React's `useState(key)` is the same as
// `select(key)` here. The `use*` methods register effects and must be called while a component
// initialises; they take getters where React takes values, so they stay reactive.
//
// Writes go through `#latest`, a plain mirror of the last state written. Svelte effect teardowns
// read state as it was before the write that caused them, so a read-modify-write on the reactive
// value inside a teardown (a ref callback cleared on unmount, for example) would write that stale
// snapshot back over newer state. React's store has no such view, so `getSnapshot()` and every
// update read `#latest`.
import { untrack } from 'svelte';

type Listener<T> = (state: T) => void;

export class Store<State> {
	static create<T, This extends Store<T>>(this: new (state: T) => This, state: T): This {
		return new this(state);
	}

	#state: State = $state.raw() as State;
	#latest: State;
	#listeners = new Set<Listener<State>>();
	// Handles recursive `setState()` calls from listeners.
	#updateTick = 0;

	constructor(state: State) {
		this.#state = state;
		this.#latest = state;
	}

	get state(): State {
		return this.#state;
	}

	subscribe = (fn: Listener<State>) => {
		this.#listeners.add(fn);
		return () => {
			this.#listeners.delete(fn);
		};
	};

	/** The latest state, read without tracking and outside any teardown view. */
	getSnapshot = () => this.#latest;

	setState(newState: State) {
		if (this.#latest === newState) return;
		this.#latest = newState;
		this.#state = newState;
		this.#updateTick += 1;
		const currentTick = this.#updateTick;
		for (const listener of this.#listeners) {
			// A listener called setState again and that call already notified everyone.
			if (currentTick !== this.#updateTick) return;
			listener(newState);
		}
	}

	update<const Key extends keyof State>(changes: Pick<State, Key>) {
		const current = this.#latest;
		for (const key in changes) {
			if (!Object.is(current[key], changes[key])) {
				this.setState({ ...current, ...changes });
				return;
			}
		}
	}

	set<Key extends keyof State>(key: Key, value: State[Key]) {
		const current = this.#latest;
		if (!Object.is(current[key], value)) {
			this.setState({ ...current, [key]: value });
		}
	}

	notifyAll() {
		this.setState({ ...this.#latest });
	}

	/** Reads a selector. Reactive when called inside a template, `$derived` or `$effect`. */
	use<F extends (state: State, ...args: any[]) => any>(
		selector: F,
		...args: SelectorArgs<F>
	): ReturnType<F> {
		return selector(this.#state, ...args);
	}
}

export type ReadonlyStore<State> = Pick<Store<State>, 'getSnapshot' | 'subscribe' | 'state'>;

type SelectorFunction<State> = (state: State, ...args: any[]) => any;
type Tail<T extends readonly any[]> = T extends readonly [any, ...infer Rest] ? Rest : [];
type SelectorArgs<S> = S extends (...params: infer P) => any ? Tail<P> : never;
type MaybeCallable = (...args: any[]) => any;
type ContextFunctionKeys<Context> = {
	[K in keyof Context]-?: Extract<Context[K], MaybeCallable> extends never ? never : K;
}[keyof Context];
type ContextFunction<Context, K extends keyof Context> = Extract<Context[K], MaybeCallable>;
type KeysAllowingUndefined<State> = {
	[K in keyof State]-?: undefined extends State[K] ? K : never;
}[keyof State];

/** Base UI's `ReactStore`. The name is kept so ported files import it unchanged. */
export class ReactStore<
	State extends object,
	Context = Record<string, never>,
	Selectors extends Record<string, SelectorFunction<State>> = Record<string, never>,
> extends Store<State> {
	readonly context: Context;
	#selectors: Selectors | undefined;
	/** The latest `useSyncedValueWithCleanup` run that wrote each key. */
	#syncedOwners = new Map<keyof State, object>();

	constructor(state: State, context: Context = {} as Context, selectors?: Selectors) {
		super(state);
		this.context = context;
		this.#selectors = selectors;
	}

	/** Keeps `key` equal to `getValue()`. Call during component init. */
	useSyncedValue<Key extends keyof State>(key: Key, getValue: () => State[Key]) {
		$effect.pre(() => {
			const value = getValue();
			untrack(() => {
				if (!Object.is(this.getSnapshot()[key], value)) this.set(key, value);
			});
		});
	}

	/**
	 * Like `useSyncedValue`, and resets `key` to `undefined` on cleanup.
	 *
	 * Svelte: React runs a removed component's cleanup before the next component's effects in the
	 * same commit; Svelte can tear an old branch down after the new one mounted (a `{#key}` swap). The
	 * newest writer owns the key, and a cleanup only clears it while this effect still owns it and
	 * the value is still the one it wrote, so a replacement with the same value keeps it too.
	 */
	useSyncedValueWithCleanup<Key extends KeysAllowingUndefined<State>>(
		key: Key,
		getValue: () => State[Key],
	) {
		$effect.pre(() => {
			const value = getValue();
			const owner = {};
			untrack(() => {
				this.#syncedOwners.set(key, owner);
				if (!Object.is(this.getSnapshot()[key], value)) this.set(key, value);
			});
			return () => {
				untrack(() => {
					if (this.#syncedOwners.get(key) !== owner) return;
					this.#syncedOwners.delete(key);
					if (Object.is(this.getSnapshot()[key], value)) {
						this.set(key, undefined as State[Key]);
					}
				});
			};
		});
	}

	useSyncedValues<const Key extends keyof State>(getStatePart: () => Pick<State, Key>) {
		$effect.pre(() => {
			const part = getStatePart();
			untrack(() => this.update(part));
		});
	}

	useControlledProp<Key extends keyof State>(
		key: Key,
		getControlled: () => State[Key] | undefined,
	) {
		$effect.pre(() => {
			const controlled = getControlled();
			untrack(() => {
				if (controlled !== undefined && !Object.is(this.getSnapshot()[key], controlled)) {
					this.setState({ ...this.getSnapshot(), [key]: controlled });
				}
			});
		});
	}

	select<Key extends keyof Selectors>(
		key: Key,
		...args: SelectorArgs<Selectors[Key]>
	): ReturnType<Selectors[Key]> {
		const selector = this.#selectors![key]!;
		return selector(this.state, ...args);
	}

	/** Reactive read. Identical to `select` in Svelte; kept so ported code reads like Base UI. */
	useState<Key extends keyof Selectors>(
		key: Key,
		...args: SelectorArgs<Selectors[Key]>
	): ReturnType<Selectors[Key]> {
		return this.select(key, ...args);
	}

	/** Points `context[key]` at the latest `getFn()`. Call during component init. */
	useContextCallback<Key extends ContextFunctionKeys<Context>>(
		key: Key,
		getFn: () => ContextFunction<Context, Key> | undefined,
	) {
		(this.context as Record<Key, unknown>)[key] = (...args: unknown[]) =>
			(getFn() as ((...a: unknown[]) => unknown) | undefined)?.(...args);
	}

	useStateSetter<const Key extends keyof State>(key: Key) {
		return (value: State[Key]) => this.set(key, value);
	}

	observe<Key extends keyof Selectors>(
		selector: Key | ((state: State) => unknown),
		listener: (newValue: any, oldValue: any, store: this) => void,
	): () => void {
		const selectFn =
			typeof selector === 'function'
				? selector
				: (this.#selectors![selector] as (state: State) => unknown);
		let prevValue = selectFn(this.getSnapshot());
		listener(prevValue, prevValue, this);
		return this.subscribe((nextState) => {
			const nextValue = selectFn(nextState);
			if (!Object.is(prevValue, nextValue)) {
				const oldValue = prevValue;
				prevValue = nextValue;
				listener(nextValue, oldValue, this);
			}
		});
	}
}
