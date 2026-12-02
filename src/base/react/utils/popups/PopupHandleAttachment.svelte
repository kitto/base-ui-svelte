<!--
  Svelte port of PopupHandleAttachment in packages/react/src/utils/popups/popupStoreUtils.ts @ v1.9.0
  Attaches a Root's store to a handle for the component's lifetime. Roots render it first, before
  their children, so its effect runs before descendants' effects and they can call the handle
  during the Root's initial mount.
-->
<script lang="ts" generics="Store">
	import type { PopupRootStoreHandle } from './popupStoreUtils.svelte.js';

	let { handle, store }: { handle: PopupRootStoreHandle<Store>; store: Store } = $props();

	$effect(() => handle.attachStore(store));
</script>
