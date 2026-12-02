<!--
	Svelte port helper: renders a `ToastNode` (text, a number or a snippet), the stand-in for
	rendering a React node in packages/react/src/toast @ v1.9.0.
-->
<script lang="ts">
	import type { ToastNode } from '../useToastManager.svelte.js';

	let { node }: { node: ToastNode } = $props();
</script>

{#if typeof node === 'function'}{@render node()}{:else if node != null && typeof node !== 'boolean'}{node}{/if}
