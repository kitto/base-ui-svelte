<!-- Svelte port of FloatingTree in packages/react/src/floating-ui-react/components/FloatingTree.tsx @ v1.9.0. Hooks are in FloatingTree.svelte.ts. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { FloatingTreeStore } from './FloatingTreeStore.js';
	import { setFloatingTreeContext } from './FloatingTree.svelte.js';

	export interface FloatingTreeProps {
		children?: Snippet;
		externalTree?: FloatingTreeStore | undefined;
	}

	let { children, externalTree }: FloatingTreeProps = $props();

	// Created once, like useRefWithInit, and only used without an external tree.
	let ownTree: FloatingTreeStore | null = null;
	setFloatingTreeContext({
		get current() {
			return externalTree ?? (ownTree ??= new FloatingTreeStore());
		},
	});
</script>

{@render children?.()}
