<!-- `StoreCapture` from Base UI's MenuRoot.test.tsx: reports the nearest Menu root's store. -->
<script lang="ts">
	import { useMenuRootContext } from '../../../../src/base/react/menu/root/MenuRootContext.svelte.js';
	import type { MenuStore } from '../../../../src/base/react/menu/store/MenuStore.js';

	let { onStore }: { onStore: (store: MenuStore<unknown>) => void } = $props();

	// svelte-ignore state_referenced_locally
	onStore(useMenuRootContext().store);
</script>
