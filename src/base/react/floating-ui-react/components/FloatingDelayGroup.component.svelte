<!-- Svelte port of FloatingDelayGroup in packages/react/src/floating-ui-react/components/FloatingDelayGroup.tsx @ v1.9.0. The hook is in FloatingDelayGroup.svelte.ts. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import { useTimeout } from '../../../utils/useTimeout.js';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { getDelay } from '../hooks/useHoverShared.js';
	import type { Delay } from '../types.js';
	import { setFloatingDelayGroupContext } from './FloatingDelayGroup.svelte.js';

	export interface FloatingDelayGroupProps {
		children?: Snippet;
		/**
		 * The delay to use for the group when it's not in the instant phase.
		 */
		delay: Delay;
		/**
		 * An optional explicit timeout to use for the group, which represents when
		 * grouping logic will no longer be active after the close delay completes.
		 * This is useful if you want grouping to “last” longer than the close delay,
		 * for example if there is no close delay at all.
		 */
		timeoutMs?: number | undefined;
	}

	let { children, delay, timeoutMs = 0 }: FloatingDelayGroupProps = $props();

	const delayRef: { current: Delay } = { current: untrack(() => delay) };
	const initialDelayRef: { current: Delay } = { current: untrack(() => delay) };
	const currentIdRef: { current: string | null | undefined } = { current: null };
	const currentContextRef = { current: null };
	const timeout = useTimeout();

	useIsoLayoutEffect(
		() => {
			initialDelayRef.current = delay;

			if (!currentIdRef.current) {
				delayRef.current = delay;
				return;
			}

			delayRef.current = {
				open: getDelay(delayRef.current, 'open'),
				close: getDelay(delay, 'close'),
			};
		},
		() => [delay],
	);

	setFloatingDelayGroupContext({
		hasProvider: true,
		delayRef,
		initialDelayRef,
		currentIdRef,
		get timeoutMs() {
			return timeoutMs;
		},
		currentContextRef,
		timeout,
	});
</script>

{@render children?.()}
