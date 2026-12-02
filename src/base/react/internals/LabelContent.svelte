<!--
	Svelte: renders an `ItemLabel` (see resolveValueLabel.ts) the way React renders a node. A snippet
	is rendered, `null`, `undefined` and booleans render nothing, anything else renders as text.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemLabel } from './resolveValueLabel.js';
	import LabelContent from './LabelContent.svelte';

	let { label }: { label: ItemLabel } = $props();
</script>

{#if Array.isArray(label)}
	{#each label as part, index (index)}<LabelContent label={part} />{/each}
{:else if typeof label === 'function'}
	{@render (label as Snippet)()}
{:else if label != null && typeof label !== 'boolean'}
	{String(label)}
{/if}
