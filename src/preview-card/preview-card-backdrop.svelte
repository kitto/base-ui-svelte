<!-- Ported from mui/base-ui packages/react/src/preview-card/backdrop/PreviewCardBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PreviewCardBackdropProps, PreviewCardBackdropState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: PreviewCardBackdropProps = $props();

	const store = usePreviewCardRootContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const state: PreviewCardBackdropState = $derived({
		open,
		transitionStatus,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !mounted,
			style: {
				pointerEvents: 'none',
				userSelect: 'none',
				WebkitUserSelect: 'none',
			},
		},
		elementProps,
	)}
	{children}
/>
