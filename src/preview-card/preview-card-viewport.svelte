<!-- Ported from mui/base-ui packages/react/src/preview-card/viewport/PreviewCardViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import { usePreviewCardPositionerContext } from '../base/react/preview-card/positioner/PreviewCardPositionerContext.svelte.js';
	import {
		popupViewportStateMapping,
		usePopupViewport,
	} from '../base/react/utils/usePopupViewport.svelte.js';
	import PopupViewportContent from '../base/react/utils/PopupViewportContent.svelte';
	import RenderElement from '../internal/render-element.svelte';
	import type { PreviewCardViewportProps, PreviewCardViewportState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: PreviewCardViewportProps = $props();

	const store = usePreviewCardRootContext();
	const positioner = usePreviewCardPositionerContext();

	const instantType = $derived(store.useState('instantType'));

	const viewport = usePopupViewport(() => ({
		store,
		side: positioner.side,
	}));

	const state: PreviewCardViewportState = $derived({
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
