<!-- Ported from mui/base-ui packages/react/src/progress/indicator/ProgressIndicator.tsx @ v1.9.0 -->
<script lang="ts">
	import { useProgressRootContext } from '../base/react/progress/root/ProgressRootContext.js';
	import { progressStateAttributesMapping } from '../base/react/progress/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ProgressIndicatorProps } from './types.js';

	/**
	 * Visualizes the completion status of the task.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Progress](https://base-ui.com/react/components/progress)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ProgressIndicatorProps = $props();

	const context = useProgressRootContext();

	const indicatorStyle = $derived(
		context.percentageValue == null
			? {}
			: {
					insetInlineStart: 0,
					height: 'inherit',
					width: `${context.percentageValue}%`,
				},
	);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={progressStateAttributesMapping}
	props={mergeProps({ style: indicatorStyle }, elementProps)}
	{children}
/>
