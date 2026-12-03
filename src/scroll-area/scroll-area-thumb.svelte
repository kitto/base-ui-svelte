<!-- Ported from mui/base-ui packages/react/src/scroll-area/thumb/ScrollAreaThumb.tsx @ v1.9.0 -->
<script lang="ts">
	import { useScrollAreaRootContext } from '../base/react/scroll-area/root/ScrollAreaRootContext.svelte.js';
	import { useScrollAreaScrollbarContext } from '../base/react/scroll-area/scrollbar/ScrollAreaScrollbarContext.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ScrollAreaThumbProps, ScrollAreaThumbState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ScrollAreaThumbProps = $props();

	const root = useScrollAreaRootContext();
	const { thumbYRef, thumbXRef, handlePointerDown, handlePointerMove, handlePointerUp } = root;

	const getOrientation = useScrollAreaScrollbarContext();
	const orientation = $derived(getOrientation());
	const vertical = $derived(orientation === 'vertical');

	const thumbState: ScrollAreaThumbState = $derived({
		scrolling: vertical ? root.scrollingY : root.scrollingX,
		orientation,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={thumbState}
	bind:ref
	refs={[vertical ? thumbYRef : thumbXRef]}
	props={mergeProps(
		{
			onpointerdown: handlePointerDown,
			onpointermove: handlePointerMove,
			onpointerup: handlePointerUp,
			onpointercancel: handlePointerUp,
			style: {
				visibility: root.hasMeasuredScrollbar ? undefined : 'hidden',
				...(vertical
					? { height: 'var(--scroll-area-thumb-height)' }
					: { width: 'var(--scroll-area-thumb-width)' }),
			},
		},
		elementProps,
	)}
	{children}
/>
