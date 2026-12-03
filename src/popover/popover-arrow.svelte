<!-- Ported from mui/base-ui packages/react/src/popover/arrow/PopoverArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { usePopoverPositionerContext } from '../base/react/popover/positioner/PopoverPositionerContext.svelte.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverArrowProps, PopoverArrowState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: PopoverArrowProps = $props();

	const store = usePopoverRootContext();
	const positioner = usePopoverPositionerContext();

	const open = $derived(store.useState('open'));

	const state: PopoverArrowState = $derived({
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
