<!--
	Ported from mui/base-ui packages/react/src/menu/root/MenuRoot.tsx @ v1.9.0 (`MenuRoot`).
	PORT(pending filter-dropdown): Base UI renders the filter provider's root under a
	`Menu.FilterProvider`. No filter provider is ported yet.
-->
<script lang="ts" generics="Payload = unknown">
	import MenuRootInternal from '../base/react/menu/root/MenuRootInternal.svelte';
	import type { MenuRootProps } from './types.js';

	let props: MenuRootProps<Payload> = $props();
</script>

<MenuRootInternal {props} />
