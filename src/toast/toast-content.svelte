<!-- Ported from mui/base-ui packages/react/src/toast/content/ToastContent.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useToastRootContext } from '../base/react/toast/root/ToastRootContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastContentProps, ToastContentState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToastContentProps = $props();

	const root = useToastRootContext();

	let contentElement = $state<HTMLDivElement | null>(null);

	function setContentElement(element: HTMLElement | null) {
		contentElement = element as HTMLDivElement | null;
	}

	useIsoLayoutEffect(
		() => {
			root.recalculateHeight();

			const node = contentElement;
			if (!node || typeof ResizeObserver !== 'function' || typeof MutationObserver !== 'function') {
				return undefined;
			}

			const resizeObserver = new ResizeObserver(() => root.recalculateHeight(true));
			const mutationObserver = new MutationObserver(() => root.recalculateHeight(true));

			resizeObserver.observe(node);
			mutationObserver.observe(node, { childList: true, subtree: true, characterData: true });

			return () => {
				resizeObserver.disconnect();
				mutationObserver.disconnect();
			};
		},
		() => [root.recalculateHeight, contentElement],
	);

	const behind = $derived(root.visibleIndex > 0);

	const partState: ToastContentState = $derived({
		expanded: root.expanded,
		behind,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[setContentElement]}
	props={elementProps}
	{children}
/>
