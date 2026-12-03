<!--
	Ported from mui/base-ui packages/react/src/menu/submenu-root/MenuSubmenuRoot.tsx @ v1.9.0
	Under `Menu.FilterProvider` it renders the filterable submenu root with the provider's options.
-->
<script lang="ts">
	import { withBindableOpen } from '../internal/bindable-open.js';
	import MenuRootInternal from '../base/react/menu/root/MenuRootInternal.svelte';
	import MenuFilterSubmenuRoot from '../base/react/menu/filter-submenu-root/MenuFilterSubmenuRoot.svelte';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { setMenuSubmenuRootContext } from '../base/react/menu/submenu-root/MenuSubmenuRootContext.svelte.js';
	import {
		setMenuFilterProviderContext,
		useMenuFilterProviderContext,
	} from '../base/react/menu/filter-provider/MenuFilterProviderContext.svelte.js';
	import type { MenuSubmenuRootProps } from './types.js';

	// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
	let { open = $bindable(), ...rest }: MenuSubmenuRootProps = $props();
	const rootProps = $derived(
		withBindableOpen<MenuSubmenuRootProps>(
			rest,
			() => open,
			(next) => {
				open = next;
			},
		),
	);

	// Throws when the submenu isn't inside a menu.
	useMenuRootContext();

	const filterProvider = useMenuFilterProviderContext();
	if (filterProvider !== null) {
		setMenuFilterProviderContext(null);
	} else {
		setMenuSubmenuRootContext({});
	}

	const internalProps = $derived({ ...rootProps, isSubmenu: true });
	const filterProps = $derived(
		filterProvider ? { ...filterProvider.options, ...rootProps } : rootProps,
	);
</script>

{#if filterProvider !== null}
	<MenuFilterSubmenuRoot props={filterProps} />
{:else}
	<MenuRootInternal props={internalProps} />
{/if}
