<!--
	`ContainedTriggerMenu`, `DetachedTriggerMenu` and `TestMenuContents` from Base UI's
	MenuRoot.test.tsx, as one component. `mode` picks the trigger placement; `none` renders
	`TestMenuContents` alone, without a trigger. `popupChildren`
	replaces `popupProps.children`, and `children` renders inside the Root before the Portal.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu } from '../../../../src/index.js';

	type Props = Record<string, unknown>;

	let {
		mode = 'contained',
		rootProps = {},
		portalProps = {},
		popupProps = {},
		triggerProps = {},
		submenuProps = {},
		submenuTriggerProps = {},
		popupChildren,
		children,
	}: {
		mode?: 'contained' | 'detached' | 'none';
		rootProps?: Props;
		portalProps?: Props;
		popupProps?: Props;
		triggerProps?: Props;
		submenuProps?: Props;
		submenuTriggerProps?: Props;
		popupChildren?: Snippet;
		children?: Snippet;
	} = $props();

	const handle = new Menu.Handle();
</script>

{#snippet contents(extraRootProps: Props)}
	<Menu.Root {...rootProps} {...extraRootProps}>
		{#if mode === 'contained'}
			<Menu.Trigger {...triggerProps}>Toggle</Menu.Trigger>
		{/if}
		{@render children?.()}
		<Menu.Portal {...portalProps}>
			<Menu.Positioner data-testid="menu-positioner">
				<Menu.Popup data-testid="menu" {...popupProps}>
					{#if popupChildren}
						{@render popupChildren()}
					{:else}
						<Menu.Item data-testid="item-1">Item 1</Menu.Item>
						<Menu.Item data-testid="item-2">Item 2</Menu.Item>
						<Menu.Item data-testid="item-3" disabled>Item 3</Menu.Item>
						<Menu.SubmenuRoot {...submenuProps}>
							<Menu.SubmenuTrigger data-testid="submenu-trigger" {...submenuTriggerProps}>
								Item 4
							</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup data-testid="submenu">
										<Menu.Item data-testid="item-4_1">Item 4.1</Menu.Item>
										<Menu.Item data-testid="item-4_2">Item 4.2</Menu.Item>
										<Menu.SubmenuRoot {...submenuProps}>
											<Menu.SubmenuTrigger
												data-testid="nested-submenu-trigger"
												{...submenuTriggerProps}
											>
												Item 4.3
											</Menu.SubmenuTrigger>
											<Menu.Portal>
												<Menu.Positioner>
													<Menu.Popup data-testid="nested-submenu">
														<Menu.Item data-testid="item-4_3_1">Item 4.3.1</Menu.Item>
														<Menu.Item data-testid="item-4_3_2">Item 4.3.2</Menu.Item>
													</Menu.Popup>
												</Menu.Positioner>
											</Menu.Portal>
										</Menu.SubmenuRoot>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
						<Menu.Item data-testid="item-5">Item 5</Menu.Item>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if mode === 'detached'}
	{@render contents({ handle })}
	<Menu.Trigger {handle} {...triggerProps}>Toggle</Menu.Trigger>
{:else}
	{@render contents({})}
{/if}
