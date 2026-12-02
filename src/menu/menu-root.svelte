<!--
	Ported from mui/base-ui packages/react/src/menu/root/MenuRoot.tsx @ v1.9.0 (`MenuRoot`).
	Under `Menu.FilterProvider` it renders the filterable root with the provider's options.
-->
<script lang="ts" generics="Payload = unknown">
	import MenuRootInternal from '../base/react/menu/root/MenuRootInternal.svelte';
	import MenuFilterRoot from '../base/react/menu/filter-root/MenuFilterRoot.svelte';
	import {
		setMenuFilterProviderContext,
		useMenuFilterProviderContext,
	} from '../base/react/menu/filter-provider/MenuFilterProviderContext.svelte.js';
	import type { MenuRootProps } from './types.js';

	let props: MenuRootProps<Payload> = $props();

	const filterProvider = useMenuFilterProviderContext();
	if (filterProvider !== null) {
		// Only the root directly inside the provider is filterable.
		setMenuFilterProviderContext(null);
	}

	const filterProps = $derived(filterProvider ? { ...filterProvider.options, ...props } : props);
</script>

{#if filterProvider !== null}
	<MenuFilterRoot props={filterProps} />
{:else}
	<MenuRootInternal {props} />
{/if}
