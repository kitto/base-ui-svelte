<!-- Svelte port of FloatingNode in packages/react/src/floating-ui-react/components/FloatingTree.tsx @ v1.9.0 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setFloatingNodeContext, useFloatingParentNodeId } from './FloatingTree.svelte.js';

	export interface FloatingNodeProps {
		children?: Snippet;
		id: string | undefined;
	}

	let { children, id }: FloatingNodeProps = $props();

	const parentId = useFloatingParentNodeId();

	setFloatingNodeContext({
		get id() {
			return id;
		},
		parentId,
	});
</script>

{@render children?.()}
