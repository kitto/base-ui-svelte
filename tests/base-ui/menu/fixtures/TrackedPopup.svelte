<!-- `TrackedPopup` from Base UI's MenuPopupTransitionState.test.tsx: reports each popup state. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useIsoLayoutEffect } from '../../../../src/base/utils/useIsoLayoutEffect.svelte.js';

	type PopupState = { open: boolean; transitionStatus: string | undefined };

	let {
		state: popupState,
		onState,
		children,
		...rest
	}: {
		state: PopupState;
		onState: (state: PopupState) => void;
		children?: Snippet;
		[key: string]: unknown;
	} = $props();

	const open = $derived(popupState.open);
	const transitionStatus = $derived(popupState.transitionStatus);
	// This is the input used by transition components such as Material UI Grow.
	const enter = $derived(open && transitionStatus !== 'starting');

	useIsoLayoutEffect(
		() => {
			onState({ open, transitionStatus });
		},
		() => [open, transitionStatus, onState],
	);
</script>

<div {...rest} data-enter={enter || undefined}>{@render children?.()}</div>
