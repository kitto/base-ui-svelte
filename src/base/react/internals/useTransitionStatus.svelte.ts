// Ported from mui/base-ui packages/react/src/internals/useTransitionStatus.ts @ v1.9.0
//
// Svelte: React updates state during render; here those branches run in `$effect.pre`, which runs
// before the DOM is updated, so the element still renders `data-starting-style` / `data-ending-style`
// on the same pass. `open` is a getter. Call during component init.
import { untrack } from 'svelte';
import { AnimationFrame } from '../../utils/useAnimationFrame.js';

/**
 * Svelte: React's `setState` inside a frame callback is a default-priority update, which React
 * renders in a later task, after the browser has styled that frame. A Svelte state write flushes
 * in a microtask inside the frame callback, before style is computed, so an element that mounted
 * since the last frame would lose `data-starting-style` before it was ever styled and no enter
 * transition would run. Writing in a task posted from the frame callback restores React's order.
 */
function afterNextFrame(callback: () => void): () => void {
	let channel: MessageChannel | null = null;
	const frame = AnimationFrame.request(() => {
		if (typeof MessageChannel === 'undefined') {
			callback();
			return;
		}
		channel = new MessageChannel();
		channel.port1.onmessage = () => {
			channel?.port1.close();
			channel = null;
			callback();
		};
		channel.port2.postMessage(null);
	});
	return () => {
		AnimationFrame.cancel(frame);
		if (channel) {
			channel.port1.onmessage = null;
			channel.port1.close();
			channel = null;
		}
	};
}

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
		return afterNextFrame(() => {
			transitionStatus = undefined;
		});
	});

	$effect.pre(() => {
		const open = getOpen();
		if (!open || !enableIdleState) return undefined;
		if (open && mounted && untrack(() => transitionStatus) !== 'idle') {
			transitionStatus = 'starting';
		}
		return afterNextFrame(() => {
			transitionStatus = 'idle';
		});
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
