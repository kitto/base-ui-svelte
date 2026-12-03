<!-- Ported from mui/base-ui packages/react/src/toast/arrow/ToastArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { useToastPositionerContext } from '../base/react/toast/positioner/ToastPositionerContext.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastArrowProps, ToastArrowState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ToastArrowProps = $props();

	const positioner = useToastPositionerContext();

	const partState: ToastArrowState = $derived({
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
	state={partState}
	bind:ref
	refs={[positioner.arrowRef as { current: HTMLElement | null }]}
	props={{
		style: positioner.arrowStyles,
		'aria-hidden': true,
		...elementProps,
	}}
	{children}
/>
