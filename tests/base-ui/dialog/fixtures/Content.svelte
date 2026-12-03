<!-- Renders a fixture's `children` prop: a string, a snippet, or nothing. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { of }: { of?: string | Snippet | null | undefined } = $props();
</script>

{#if typeof of === 'string'}{of}{:else if of}{@render of()}{/if}
