<!-- Ported from mui/base-ui packages/react/src/preview-card/arrow/PreviewCardArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import { usePreviewCardPositionerContext } from '../base/react/preview-card/positioner/PreviewCardPositionerContext.svelte.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PreviewCardArrowProps, PreviewCardArrowState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: PreviewCardArrowProps = $props();

	const store = usePreviewCardRootContext();
	const positioner = usePreviewCardPositionerContext();

	const open = $derived(store.useState('open'));

	const state: PreviewCardArrowState = $derived({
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
