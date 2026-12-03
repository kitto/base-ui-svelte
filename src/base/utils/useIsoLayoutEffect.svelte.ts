// Svelte port of packages/utils/src/useIsoLayoutEffect.ts @ v1.9.0
//
// React's dependency array becomes `getDeps`: the effect tracks only what `getDeps` reads and runs
// `effect` untracked, so a ported effect re-runs on exactly the changes the React one did. Without
// `getDeps` the effect tracks everything it reads, the nearest match to React's "every render".
// `$effect` runs after the DOM updates and before paint, like a layout effect, so refs are set.
// Call during component init.
import { untrack } from 'svelte';

type Cleanup = void | (() => void);

export function useIsoLayoutEffect(effect: () => Cleanup, getDeps?: () => readonly unknown[]) {
	if (getDeps === undefined) {
		$effect(effect);
		return;
	}
	$effect(() => {
		getDeps();
		return untrack(effect);
	});
}

/** The pre-DOM-update variant, for syncing state that the same update's template reads. */
export function useIsoLayoutEffectPre(effect: () => Cleanup, getDeps: () => readonly unknown[]) {
	$effect.pre(() => {
		getDeps();
		return untrack(effect);
	});
}
