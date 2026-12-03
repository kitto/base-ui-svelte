// Ported from mui/base-ui packages/react/src/internals/useAnimationsFinished.ts @ v1.9.0
// Svelte: `ReactDOM.flushSync` is Svelte's `flushSync`. `elementOrRef` may be a getter.
import { flushSync } from 'svelte';
import { useAnimationFrame } from '../../utils/useAnimationFrame.js';
import { NOOP } from '../../utils/empty.js';
import { getFiniteAnimations } from '../utils/getFiniteAnimations.js';
import * as TransitionStatusDataAttributes from './TransitionStatusDataAttributes.js';

declare global {
	var BASE_UI_ANIMATIONS_DISABLED: boolean | undefined;
}

export type ElementSource =
	| { current: HTMLElement | null }
	| HTMLElement
	| null
	| (() => HTMLElement | null | undefined);

export function resolveElement(source: ElementSource): HTMLElement | null {
	if (source == null) return null;
	if (typeof source === 'function') return source() ?? null;
	if ('current' in source) return source.current;
	return source;
}

let pendingCallbacks: Array<() => void> | null = null;

function flushBeforePaint(fn: () => void) {
	if (!pendingCallbacks) {
		const callbacks: Array<() => void> = [];
		pendingCallbacks = callbacks;
		queueMicrotask(() => {
			pendingCallbacks = null;
			flushSync(() => {
				for (const callback of callbacks) callback();
			});
		});
	}
	pendingCallbacks.push(fn);
}

/**
 * Executes a function once all animations have finished on the provided element.
 * Call during component init.
 */
export function useAnimationsFinished(
	elementOrRef: ElementSource,
	waitForStartingStyleRemoved: boolean | (() => boolean) = false,
	batch = false,
) {
	const frame = useAnimationFrame();

	return (fnToExecute: () => void, signal: AbortSignal | null = null) => {
		frame.cancel();

		const element = resolveElement(elementOrRef);
		if (element == null) return;
		const resolvedElement = element;

		const done = () => {
			if (!batch) {
				// PORT: Svelte's `flushSync(fn)` flushes pending effects before `fn`. React has
				// already committed a discrete update, such as a click that reopens the popup,
				// by now, so that flush can run the cleanup that aborts this wait. Re-check here.
				flushSync(() => {
					if (!signal?.aborted) fnToExecute();
				});
				return;
			}
			flushBeforePaint(() => {
				if (!signal?.aborted) fnToExecute();
			});
		};

		if (
			typeof resolvedElement.getAnimations !== 'function' ||
			globalThis.BASE_UI_ANIMATIONS_DISABLED
		) {
			fnToExecute();
			return;
		}

		function exec() {
			Promise.all(
				getFiniteAnimations(resolvedElement).map((animation) => animation.finished.then(NOOP)),
			).then(
				() => {
					if (!signal?.aborted) done();
				},
				() => {
					if (signal?.aborted) return;
					const currentAnimations = getFiniteAnimations(resolvedElement);
					if (
						currentAnimations.some(
							(animation) => animation.pending || animation.playState !== 'finished',
						)
					) {
						exec();
						return;
					}
					done();
				},
			);
		}

		const waitForStarting =
			typeof waitForStartingStyleRemoved === 'function'
				? waitForStartingStyleRemoved()
				: waitForStartingStyleRemoved;

		if (waitForStarting) {
			const startingStyleAttribute = TransitionStatusDataAttributes.startingStyle;
			if (!resolvedElement.hasAttribute(startingStyleAttribute)) {
				frame.request(exec);
				return;
			}
			const attributeObserver = new MutationObserver(() => {
				if (!resolvedElement.hasAttribute(startingStyleAttribute)) {
					attributeObserver.disconnect();
					exec();
				}
			});
			attributeObserver.observe(resolvedElement, {
				attributes: true,
				attributeFilter: [startingStyleAttribute],
			});
			signal?.addEventListener('abort', () => attributeObserver.disconnect(), { once: true });
			return;
		}

		frame.request(exec);
	};
}
