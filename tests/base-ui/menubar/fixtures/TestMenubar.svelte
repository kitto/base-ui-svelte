<!--
	`ContainedTriggerMenubar`, `DetachedTriggerMenubar` and `MultipleContainedTriggersMenubar` from
	Base UI's Menubar.test.tsx @ v1.9.0, as one component. `mode` picks the trigger placement; the
	other props go to the Menubar.
-->
<script lang="ts">
	import { Menu, Menubar, type MenubarProps } from '../../../../src/index.js';
	import DynamicMenu from './DynamicMenu.svelte';
	import { menuContents, type MenuDefinition } from './menuContents.js';

	let {
		mode = 'contained',
		...props
	}: MenubarProps & { mode?: 'contained' | 'detached' | 'multiple' } = $props();

	const testMenuHandle = new Menu.Handle<MenuDefinition>();
</script>

{#if mode === 'contained'}
	<Menubar {...props} style="max-width: 25vw; display: flex">
		<Menu.Root>
			<Menu.Trigger data-testid="file-trigger">File</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner data-testid="file-menu">
					<Menu.Popup>
						<Menu.Item data-testid="file-item-1">Open</Menu.Item>
						<Menu.Item data-testid="file-item-2">Save</Menu.Item>
						<Menu.SubmenuRoot>
							<Menu.SubmenuTrigger data-testid="share-trigger">Share</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner data-testid="share-menu">
									<Menu.Popup>
										<Menu.Item data-testid="share-item-1">Email</Menu.Item>
										<Menu.Item data-testid="share-item-2">Print</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<Menu.Root>
			<Menu.Trigger data-testid="edit-trigger">Edit</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner data-testid="edit-menu">
					<Menu.Popup>
						<Menu.Item data-testid="edit-item-1">Copy</Menu.Item>
						<Menu.Item data-testid="edit-item-2">Paste</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
		<Menu.Root>
			<Menu.Trigger data-testid="view-trigger">View</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner data-testid="view-menu">
					<Menu.Popup>
						<Menu.Item data-testid="view-item-1">Zoom In</Menu.Item>
						<Menu.Item data-testid="view-item-2">Zoom Out</Menu.Item>
						<Menu.SubmenuRoot>
							<Menu.SubmenuTrigger data-testid="layout-trigger">Layout</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner data-testid="layout-menu">
									<Menu.Popup>
										<Menu.RadioGroup defaultValue="single">
											<Menu.RadioItem value="single" data-testid="layout-item-1">
												Single column
											</Menu.RadioItem>
											<Menu.RadioItem value="two" data-testid="layout-item-2">
												Two columns
											</Menu.RadioItem>
										</Menu.RadioGroup>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menubar>
{:else if mode === 'detached'}
	<Menubar {...props} style="max-width: 25vw; display: flex">
		{#each Object.entries(menuContents) as [key, menuDef] (key)}
			<Menu.Trigger handle={testMenuHandle} payload={menuDef} data-testid={menuDef.triggerTestId}>
				{menuDef.label}
			</Menu.Trigger>
		{/each}
	</Menubar>
	<DynamicMenu handle={testMenuHandle} />
{:else}
	<Menubar {...props} style="max-width: 25vw; display: flex">
		<DynamicMenu>
			{#each Object.entries(menuContents) as [key, menuDef] (key)}
				<Menu.Trigger payload={menuDef} data-testid={menuDef.triggerTestId}>
					{menuDef.label}
				</Menu.Trigger>
			{/each}
		</DynamicMenu>
	</Menubar>
{/if}
