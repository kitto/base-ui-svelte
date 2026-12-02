<!-- Svelte port of FloatingTree in packages/react/src/floating-ui-react/components/FloatingTree.tsx @ v1.9.0. Named FloatingTreeProvider because FloatingTree.svelte.ts holds the hooks. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import { FloatingTreeStore } from './FloatingTreeStore.js';
	import { setFloatingTreeContext } from './FloatingTree.svelte.js';

	export interface FloatingTreeProps {
		children?: Snippet;
		externalTree?: FloatingTreeStore | undefined;
	}

	let { children, externalTree }: FloatingTreeProps = $props();

	// Created once, like useRefWithInit.
	const tree = untrack(() => externalTree) ?? new FloatingTreeStore();
	setFloatingTreeContext(tree);
</script>

{@render children?.()}
