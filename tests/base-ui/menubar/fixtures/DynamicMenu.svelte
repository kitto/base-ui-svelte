<!-- `DynamicMenu` from Base UI's Menubar.test.tsx @ v1.9.0. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu, type MenuHandle } from '../../../../src/index.js';
	import MenuContentItem from './MenuContentItem.svelte';
	import type { MenuDefinition } from './menuContents.js';

	let { handle, children: triggers }: { handle?: MenuHandle<MenuDefinition>; children?: Snippet } =
		$props();
</script>

<Menu.Root {handle}>
	{#snippet children({ payload })}
		{@const menu = payload as MenuDefinition | undefined}
		{@render triggers?.()}
		<Menu.Portal>
			<Menu.Positioner data-testid={menu?.menuTestId}>
				<Menu.Popup>
					{#each menu?.items ?? [] as item, index (index)}
						<MenuContentItem {item} />
					{/each}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	{/snippet}
</Menu.Root>
