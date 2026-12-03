<!--
	Svelte: stands in for `<FieldRootContext.Provider value={…}>` around a subtree, since a Svelte
	context is set by a component.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setFieldRootContext, type FieldRootContext } from './FieldRootContext.svelte.js';

	let { value, children }: { value: FieldRootContext; children: Snippet } = $props();

	// The provided context is fixed for the subtree's lifetime.
	// svelte-ignore state_referenced_locally
	setFieldRootContext(value);
</script>

{@render children()}
