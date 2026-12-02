<!-- Ported from mui/base-ui packages/react/src/tooltip/arrow/TooltipArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { useTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import { useTooltipPositionerContext } from '../base/react/tooltip/positioner/TooltipPositionerContext.svelte.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { TooltipArrowProps, TooltipArrowState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TooltipArrowProps = $props();

	const store = useTooltipRootContext();
	const positioner = useTooltipPositionerContext();

	const open = $derived(store.useState('open'));
	const instantType = $derived(store.useState('instantType'));

	const state: TooltipArrowState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		uncentered: positioner.arrowUncentered,
		instant: instantType,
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
