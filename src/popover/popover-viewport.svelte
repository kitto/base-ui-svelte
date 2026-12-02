<!-- Ported from mui/base-ui packages/react/src/popover/viewport/PopoverViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { usePopoverPositionerContext } from '../base/react/popover/positioner/PopoverPositionerContext.svelte.js';
	import {
		popupViewportStateMapping,
		usePopupViewport,
	} from '../base/react/utils/usePopupViewport.svelte.js';
	import PopupViewportContent from '../base/react/utils/PopupViewportContent.svelte';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverViewportProps, PopoverViewportState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: PopoverViewportProps = $props();

	const store = usePopoverRootContext();
	const positioner = usePopoverPositionerContext();

	const instantType = $derived(store.useState('instantType'));

	const viewport = usePopupViewport(() => ({
		store,
		side: positioner.side,
	}));

	const state: PopoverViewportState = $derived({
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
