<!-- Ported from mui/base-ui packages/react/src/menu/arrow/MenuArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useMenuPositionerContext } from '../base/react/menu/positioner/MenuPositionerContext.svelte.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuArrowProps, MenuArrowState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenuArrowProps = $props();

	const { store } = useMenuRootContext();
	const positioner = useMenuPositionerContext();
	const open = $derived(store.useState('open'));

	const state: MenuArrowState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		uncentered: positioner.arrowUncentered,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[positioner.arrowRef as { current: HTMLElement | null }]}
	stateAttributesMapping={popupStateMapping}
	props={{
		style: positioner.arrowStyles,
		'aria-hidden': true,
		...elementProps,
	}}
	{children}
/>
