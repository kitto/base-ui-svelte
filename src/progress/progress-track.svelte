<!-- Ported from mui/base-ui packages/react/src/progress/track/ProgressTrack.tsx @ v1.9.0 -->
<script lang="ts">
	import { useProgressRootContext } from '../base/react/progress/root/ProgressRootContext.js';
	import { progressStateAttributesMapping } from '../base/react/progress/root/stateAttributesMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ProgressTrackProps } from './types.js';

	/**
	 * Contains the progress bar indicator.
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
	}: ProgressTrackProps = $props();

	const context = useProgressRootContext();
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={progressStateAttributesMapping}
	props={elementProps}
	{children}
/>
