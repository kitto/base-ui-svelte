<!-- Ported from mui/base-ui packages/react/src/meter/indicator/MeterIndicator.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useMeterRootContext } from '../base/react/meter/root/MeterRootContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MeterIndicatorProps, MeterIndicatorState } from './types.js';

	/**
	 * Visualizes the position of the value along the range.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Meter](https://base-ui.com/react/components/meter)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MeterIndicatorProps = $props();

	const context = useMeterRootContext();

	const state: MeterIndicatorState = EMPTY_OBJECT;
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={mergeProps(
		{
			style: {
				insetInlineStart: 0,
				height: 'inherit',
				width: `${context.percentageValue}%`,
			},
		},
		elementProps,
	)}
	{children}
/>
