// Svelte port of packages/utils/src/usePreviousValue.ts @ v1.9.0
// Svelte: the value comes through a getter and the result is a getter. Call during component init.
import { untrack } from 'svelte';

/** The value before the latest change, or `null` before the first change. */
export function usePreviousValue<T>(getValue: () => T): () => T | null {
	let record: { current: T; previous: T | null } = {
		current: untrack(getValue),
		previous: null,
	};
	const previous = $derived.by(() => {
		const value = getValue();
		if (!Object.is(value, record.current)) {
			record = { current: value, previous: record.current };
		}
		return record.previous;
	});
	return () => previous;
}
