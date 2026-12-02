<!-- Fixture for ScrollAreaRoot.test.ts "context stability". Stands in for Base UI's `ContextProbe`,
     which counts committed renders of a component that reads ScrollAreaRootContext. -->
<script lang="ts">
	import { useScrollAreaRootContext } from '../../../../src/base/react/scroll-area/root/ScrollAreaRootContext.svelte.js';

	let { onCommit }: { onCommit: () => void } = $props();

	const root = useScrollAreaRootContext();

	$effect(() => {
		void root.cornerSize;
		onCommit();
	});
</script>
