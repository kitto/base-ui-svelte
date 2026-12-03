<!--
	`TwoTriggerMenu` from Base UI's MenuRoot.detached-triggers.test.tsx: two triggers for one menu,
	as Root children (`contained`) or outside the Root, connected with a handle (`detached`).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu } from '../../../../src/index.js';

	let { mode, children }: { mode: 'contained' | 'detached'; children: Snippet } = $props();

	const handle = Menu.createHandle();
</script>

{#if mode === 'contained'}
	<Menu.Root>
		<Menu.Trigger>Trigger 1</Menu.Trigger>
		<Menu.Trigger>Trigger 2</Menu.Trigger>
		{@render children()}
	</Menu.Root>
{:else}
	<Menu.Trigger {handle}>Trigger 1</Menu.Trigger>
	<Menu.Trigger {handle}>Trigger 2</Menu.Trigger>
	<Menu.Root {handle}>{@render children()}</Menu.Root>
{/if}
