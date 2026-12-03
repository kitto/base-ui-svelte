<!-- Ported from mui/base-ui packages/react/src/drawer/content/DrawerContent.tsx @ v1.9.0 -->
<script lang="ts">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { DRAWER_CONTENT_ATTRIBUTE } from '../base/react/drawer/content/drawerContentAttribute.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DrawerContentProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: DrawerContentProps = $props();

	useDialogRootContext();
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	bind:ref
	props={mergeProps({ [DRAWER_CONTENT_ATTRIBUTE]: '' }, elementProps)}
	{children}
/>
