<!-- `renderMenuContentItem` from Base UI's Menubar.test.tsx @ v1.9.0, as a recursive component. -->
<script lang="ts">
	import { Menu } from '../../../../src/index.js';
	import Self from './MenuContentItem.svelte';
	import type { ContentItem } from './menuContents.js';

	let { item }: { item: ContentItem } = $props();
</script>

{#if item.type === 'item'}
	<Menu.Item
		disabled={item.disabled}
		closeOnClick={item.closeOnClick}
		onclick={item.onClick}
		data-testid={item.testId}
	>
		{item.label}
	</Menu.Item>
{:else if item.type === 'submenu'}
	<Menu.SubmenuRoot>
		<Menu.SubmenuTrigger data-testid={item.testId}>{item.label}</Menu.SubmenuTrigger>
		<Menu.Portal>
			<Menu.Positioner data-testid={item.menuTestId}>
				<Menu.Popup>
					{#each item.items as subItem, subIndex (subIndex)}
						<Self item={subItem} />
					{/each}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
{:else if item.type === 'radioGroup'}
	<Menu.RadioGroup defaultValue={item.defaultValue}>
		{#each item.items as radioItem, radioIndex (radioIndex)}
			<Self item={radioItem} />
		{/each}
	</Menu.RadioGroup>
{:else if item.type === 'radioItem'}
	<Menu.RadioItem value={item.value} data-testid={item.testId} disabled={item.disabled}>
		{item.label}
	</Menu.RadioItem>
{/if}
