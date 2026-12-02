<!-- Ported from mui/base-ui packages/react/src/scroll-area/corner/ScrollAreaCorner.tsx @ v1.9.0 -->
<script lang="ts">
	import { useScrollAreaRootContext } from '../base/react/scroll-area/root/ScrollAreaRootContext.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ScrollAreaCornerProps, ScrollAreaCornerState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ScrollAreaCornerProps = $props();

	const root = useScrollAreaRootContext();
	const { cornerRef } = root;

	const cornerState: ScrollAreaCornerState = {};
</script>

{#if !root.hiddenState.corner}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={cornerState}
		bind:ref
		refs={[cornerRef]}
		props={mergeProps(
			{
				'aria-hidden': true,
				style: {
					position: 'absolute',
					bottom: 0,
					insetInlineEnd: 0,
					width: root.cornerSize.width,
					height: root.cornerSize.height,
				},
			},
			elementProps,
		)}
		{children}
	/>
{/if}
