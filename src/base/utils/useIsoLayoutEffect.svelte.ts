// Svelte port of packages/utils/src/useIsoLayoutEffect.ts @ v1.9.0
//
// React's dependency array becomes `getDeps`: the effect tracks only what `getDeps` reads and runs
// `effect` untracked, so a ported effect re-runs on exactly the changes the React one did. Without
// `getDeps` the effect tracks everything it reads, the nearest match to React's "every render".
// Like React, the deps are compared with `Object.is`: reading `props.x` from a derived object
// re-evaluates `getDeps` whenever any prop changes, but the effect only re-runs when a dep differs.
// `$effect` runs after the DOM updates and before paint, like a layout effect, so refs are set.
// Call during component init.
import { untrack } from 'svelte';

type Cleanup = void | (() => void);

function depsChanged(prev: readonly unknown[] | undefined, next: readonly unknown[]) {
	if (prev === undefined || prev.length !== next.length) {
		return true;
	}
	for (let i = 0; i < next.length; i += 1) {
		if (!Object.is(prev[i], next[i])) {
			return true;
		}
	}
	return false;
}

/** A number that changes only when a dep changes, so an effect reading it re-runs like React's. */
function useDepsVersion(getDeps: () => readonly unknown[]) {
	let prev: readonly unknown[] | undefined;
	let version = 0;
	const current = $derived.by(() => {
		const next = getDeps();
		if (depsChanged(prev, next)) {
			prev = next;
			version += 1;
		}
		return version;
	});
	return () => current;
}

export function useIsoLayoutEffect(effect: () => Cleanup, getDeps?: () => readonly unknown[]) {
	if (getDeps === undefined) {
		$effect(effect);
		return;
	}
	const depsVersion = useDepsVersion(getDeps);
	$effect(() => {
		depsVersion();
		return untrack(effect);
	});
}

/** The pre-DOM-update variant, for syncing state that the same update's template reads. */
export function useIsoLayoutEffectPre(effect: () => Cleanup, getDeps: () => readonly unknown[]) {
	const depsVersion = useDepsVersion(getDeps);
	$effect.pre(() => {
		depsVersion();
		return untrack(effect);
	});
}
