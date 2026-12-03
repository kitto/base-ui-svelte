<!-- `CaptureTriggerIds` from Base UI's MenuRoot.triggerless.test.tsx. -->
<script lang="ts">
	import { useMenuRootContext } from '../../../../src/base/react/menu/root/MenuRootContext.svelte.js';
	import { useIsoLayoutEffect } from '../../../../src/base/utils/useIsoLayoutEffect.svelte.js';

	let { registered }: { registered: (...args: unknown[]) => void } = $props();

	const { store } = useMenuRootContext();
	useIsoLayoutEffect(
		() => {
			registered(store, store.select('floatingNodeId'), store.select('floatingParentNodeId'));
		},
		() => [store],
	);
</script>
