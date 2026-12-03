<!-- Fixture for store.test.ts. Stands in for Base UI's `StoreProbe`, which reads the Select store. -->
<script lang="ts">
	import { useSelectRootContext } from '../../../../src/base/react/select/root/SelectRootContext.js';
	import type { SelectStore } from '../../../../src/base/react/select/store.js';

	let { storeRef }: { storeRef: { current: SelectStore | null } } = $props();

	// svelte-ignore state_referenced_locally
	storeRef.current = useSelectRootContext();
</script>
