<!-- Ported from mui/base-ui packages/react/src/navigation-menu/item/NavigationMenuItem.tsx @ v1.9.0 -->
<script lang="ts">
	import { setNavigationMenuItemContext } from '../base/react/navigation-menu/item/NavigationMenuItemContext.svelte.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuItemProps } from './types.js';

	let {
		render,
		class: className,
		style,
		value: valueProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuItemProps = $props();

	const uid = $props.id();
	const fallbackValue = useBaseUiId(undefined, uid);
	const value = $derived(valueProp ?? fallbackValue);

	setNavigationMenuItemContext({
		get value() {
			return value;
		},
	});
</script>

<RenderElement
	tag="li"
	{render}
	class={className}
	{style}
	bind:ref
	props={elementProps}
	{children}
/>
