<!-- Ported from mui/base-ui packages/react/src/scroll-area/content/ScrollAreaContent.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useScrollAreaViewportContext } from '../base/react/scroll-area/viewport/ScrollAreaViewportContext.svelte.js';
	import { useScrollAreaRootContext } from '../base/react/scroll-area/root/ScrollAreaRootContext.svelte.js';
	import { scrollAreaStateAttributesMapping } from '../base/react/scroll-area/root/stateAttributes.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ScrollAreaContentProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ScrollAreaContentProps = $props();

	const { computeThumbPosition } = useScrollAreaViewportContext();
	const root = useScrollAreaRootContext();

	const contentWrapperRef: { current: HTMLDivElement | null } = { current: null };
	const computeOnInitialResize = untrack(() => root.hasMeasuredScrollbar);

	useIsoLayoutEffect(
		() => {
			if (typeof ResizeObserver === 'undefined') {
				return undefined;
			}

			let hasInitialized = false;
			const resizeObserver = new ResizeObserver(() => {
				if (!hasInitialized) {
					hasInitialized = true;

					// ResizeObserver fires once upon observing. Skip that initial call to avoid
					// double-calculating the thumb position on mount, unless the content mounted
					// after the viewport's initial measurement (in which case this fire is what
					// brings the overflow state in sync).
					if (!computeOnInitialResize) {
						return;
					}
				}

				computeThumbPosition();
			});

			if (contentWrapperRef.current) {
				resizeObserver.observe(contentWrapperRef.current);
			}

			return () => {
				resizeObserver.disconnect();
			};
		},
		() => [],
	);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={root.viewportState}
	bind:ref
	refs={[contentWrapperRef]}
	stateAttributesMapping={scrollAreaStateAttributesMapping}
	props={mergeProps(
		{
			role: 'presentation',
			style: {
				minWidth: 'fit-content',
			},
		},
		elementProps,
	)}
	{children}
/>
