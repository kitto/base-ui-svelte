<!-- `RenderNextMicrotask` from Base UI's MenuRoot.test.tsx: renders its children a microtask after mount. -->
<script lang="ts">
	import { flushSync, type Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
	let ready = $state(false);

	$effect(() => {
		queueMicrotask(() => flushSync(() => (ready = true)));
	});
</script>

{#if ready}
	{@render children()}
{/if}
