<!--
  Svelte port of PopupHandleAttachment in packages/react/src/utils/popups/popupStoreUtils.ts @ v1.9.0
  Attaches a Root's store to a handle for the component's lifetime. Roots render it first, before
  their children, so its effect runs before descendants' effects and they can call the handle
  during the Root's initial mount.
-->
<script lang="ts" generics="Store">
	import { untrack } from 'svelte';
	import type { PopupRootStoreHandle } from './popupStoreUtils.svelte.js';

	let { handle, store }: { handle: PopupRootStoreHandle<Store>; store: Store } = $props();

	// Base UI's deps are [handle, store]; nothing attachStore reads should re-run it.
	$effect(() => {
		const currentHandle = handle;
		const currentStore = store;
		return untrack(() => currentHandle.attachStore(currentStore));
	});
</script>
