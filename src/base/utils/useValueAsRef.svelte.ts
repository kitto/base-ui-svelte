// Svelte port of mui/base-ui packages/utils/src/useValueAsRef.ts @ v1.9.0
//
// Takes a getter. `current` is a plain mirror of the value, updated in a layout-timed effect like
// Base UI's, so code that runs later (a microtask, a frame, a timeout) reads the latest committed
// value without subscribing, and keeps reading the last one after the component is destroyed.
// Reading a prop or `$derived` there instead warns `derived_inert` once the owner is gone.
// Call during component init.
import { untrack } from 'svelte';

export interface LatestRef<T> {
	current: T;
}

export function useValueAsRef<T>(getValue: () => T): LatestRef<T> {
	const latest: LatestRef<T> = { current: untrack(getValue) };
	$effect(() => {
		latest.current = getValue();
	});
	return latest;
}
