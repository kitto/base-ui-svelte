<!--
	Ported from mui/base-ui packages/react/src/menu/submenu-root/MenuSubmenuRoot.tsx @ v1.9.0
	PORT(pending filter-dropdown): Base UI renders the filter provider's submenu root under a
	`Menu.FilterProvider`. No filter provider is ported yet.
-->
<script lang="ts">
	import MenuRootInternal from '../base/react/menu/root/MenuRootInternal.svelte';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { setMenuSubmenuRootContext } from '../base/react/menu/submenu-root/MenuSubmenuRootContext.svelte.js';
	import type { MenuSubmenuRootProps } from './types.js';

	let props: MenuSubmenuRootProps = $props();

	// Throws when the submenu isn't inside a menu.
	useMenuRootContext();

	setMenuSubmenuRootContext({});

	const internalProps = $derived({ ...props, isSubmenu: true });
</script>

<MenuRootInternal props={internalProps} />
