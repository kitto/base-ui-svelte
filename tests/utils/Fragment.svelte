<!-- Test helper: renders its children unchanged, standing in for React.Fragment. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children?: Snippet } = $props();
</script>

{@render children?.()}
