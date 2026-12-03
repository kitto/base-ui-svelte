<!-- Root of a portal subtree. FloatingPortal mounts it into the container with the parent's context. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { content }: { content: Snippet } = $props();
</script>

{@render content()}
