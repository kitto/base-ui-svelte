<!-- Ported from mui/base-ui packages/react/src/navigation-menu/icon/NavigationMenuIcon.tsx @ v1.9.0 -->
<script lang="ts">
	import { useNavigationMenuRootContext } from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuItemContext } from '../base/react/navigation-menu/item/NavigationMenuItemContext.svelte.js';
	import { triggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuIconProps, NavigationMenuIconState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuIconProps = $props();

	const item = useNavigationMenuItemContext();
	const root = useNavigationMenuRootContext();

	const isActiveItem = $derived(root.open && root.value === item.value);

	const iconState: NavigationMenuIconState = $derived({
		open: isActiveItem,
	});
</script>

{#snippet defaultIcon()}▼{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={iconState}
	bind:ref
	stateAttributesMapping={triggerOpenStateMapping}
	props={{ 'aria-hidden': true, ...elementProps }}
	children={children ?? defaultIcon}
/>
