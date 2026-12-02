<!-- Ported from mui/base-ui packages/react/src/tooltip/viewport/TooltipViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { useTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import { useTooltipPositionerContext } from '../base/react/tooltip/positioner/TooltipPositionerContext.svelte.js';
	import {
		popupViewportStateMapping,
		usePopupViewport,
	} from '../base/react/utils/usePopupViewport.svelte.js';
	import PopupViewportContent from '../base/react/utils/PopupViewportContent.svelte';
	import RenderElement from '../internal/render-element.svelte';
	import type { TooltipViewportProps, TooltipViewportState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TooltipViewportProps = $props();

	const store = useTooltipRootContext();
	const positioner = useTooltipPositionerContext();

	const instantType = $derived(store.useState('instantType'));

	const viewport = usePopupViewport(() => ({
		store,
		side: positioner.side,
	}));

	const state: TooltipViewportState = $derived({
		activationDirection: viewport.state.activationDirection,
		transitioning: viewport.state.transitioning,
		instant: instantType,
	});
</script>

{#snippet content()}
	<PopupViewportContent {viewport} {children} />
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	stateAttributesMapping={popupViewportStateMapping}
	props={elementProps}
	children={content}
/>
