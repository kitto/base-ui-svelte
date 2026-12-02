<!-- Renders a part with props and a bindable ref. The default conformance wrapper. -->
<script lang="ts">
	import type { Component } from 'svelte';

	let {
		Part,
		partProps = {},
		ref = $bindable(null),
	}: {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		Part: Component<any>;
		partProps?: Record<string, unknown>;
		ref?: unknown;
	} = $props();
</script>

<Part {...partProps} bind:ref />
