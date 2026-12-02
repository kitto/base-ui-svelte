// Ported from mui/base-ui packages/react/src/internals/useTransitionStatus.ts @ v1.9.0
//
// Svelte: React updates state during render; here those branches run in `$effect.pre`, which runs
// before the DOM is updated, so the element still renders `data-starting-style` / `data-ending-style`
// on the same pass. `open` is a getter. Call during component init.
import { untrack } from 'svelte';
import { AnimationFrame } from '../../utils/useAnimationFrame.js';

export type TransitionStatus = 'starting' | 'ending' | 'idle' | undefined;

export interface TransitionStatusResult {
	readonly mounted: boolean;
	setMounted: (mounted: boolean) => void;
	readonly transitionStatus: TransitionStatus;
}

export function useTransitionStatus(
	getOpen: () => boolean,
	enableIdleState: boolean = false,
	deferEndingState: boolean = false,
	animateInitialOpen: boolean = false,
): TransitionStatusResult {
	const initialOpen = untrack(getOpen);
	let transitionStatus = $state<TransitionStatus>(
		initialOpen && enableIdleState ? 'idle' : undefined,
	);
	let mounted = $state(initialOpen && !animateInitialOpen);

	// The render-phase branches of the React hook.
	$effect.pre(() => {
		const open = getOpen();
		const isMounted = mounted;
		const status = transitionStatus;
		untrack(() => {
			if (open && !isMounted) {
				mounted = true;
				transitionStatus = 'starting';
				return;
			}
			if (!open && isMounted && status !== 'ending' && !deferEndingState) {
				transitionStatus = 'ending';
				return;
			}
			if (!open && !isMounted && status === 'ending') {
				transitionStatus = undefined;
			}
		});
	});

	$effect.pre(() => {
		const open = getOpen();
		if (!open && mounted && transitionStatus !== 'ending' && deferEndingState) {
			const frame = AnimationFrame.request(() => {
				transitionStatus = 'ending';
			});
			return () => AnimationFrame.cancel(frame);
		}
		return undefined;
	});

	$effect.pre(() => {
		const open = getOpen();
		// Nothing to clear when the element mounted open or reopened after its exit settled.
		if (!open || enableIdleState || transitionStatus === undefined) {
			return undefined;
		}
		const frame = AnimationFrame.request(() => {
			transitionStatus = undefined;
		});
		return () => AnimationFrame.cancel(frame);
	});

	$effect.pre(() => {
		const open = getOpen();
		if (!open || !enableIdleState) return undefined;
		if (open && mounted && untrack(() => transitionStatus) !== 'idle') {
			transitionStatus = 'starting';
		}
		const frame = AnimationFrame.request(() => {
			transitionStatus = 'idle';
		});
		return () => AnimationFrame.cancel(frame);
	});

	return {
		get mounted() {
			return mounted;
		},
		setMounted(value: boolean) {
			mounted = value;
		},
		get transitionStatus() {
			return transitionStatus;
		},
	};
}
