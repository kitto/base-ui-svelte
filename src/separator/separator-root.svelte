<!-- Ported from mui/base-ui packages/react/src/separator/Separator.tsx @ v1.9.0 -->
<script lang="ts">
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SeparatorProps, SeparatorState } from './types.js';

	/**
	 * A separator element accessible to screen readers.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Separator](https://base-ui.com/react/components/separator)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		orientation = 'horizontal',
		children,
		...elementProps
	}: SeparatorProps = $props();

	const state: SeparatorState = $derived({ orientation });
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={mergeProps({ role: 'separator', 'aria-orientation': orientation }, elementProps)}
	{children}
/>
