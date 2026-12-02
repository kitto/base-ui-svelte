<!--
	Outer host for describeConformance. Renders `Wrapper` (which places `Part` inside whatever root
	it needs) and reports the part's bound `ref` through `onRef`.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import PartHost from './PartHost.svelte';

	let {
		Wrapper = PartHost,
		Part,
		partProps = {},
		onRef,
	}: {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		Wrapper?: Component<any>;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		Part: Component<any>;
		partProps?: Record<string, unknown>;
		onRef?: (ref: unknown) => void;
	} = $props();

	let ref = $state<unknown>(null);

	$effect(() => {
		onRef?.(ref);
	});
</script>

<Wrapper {Part} {partProps} bind:ref />
