<!--
	Ported from mui/base-ui packages/react/src/slider/track/SliderTrack.tsx @ v1.9.0
-->
<script lang="ts">
	import { useSliderRootContext } from '../base/react/slider/root/SliderRootContext.js';
	import { sliderStateAttributesMapping } from '../base/react/slider/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SliderTrackProps } from './types.js';

	/**
	 * Contains the slider indicator and represents the entire range of the slider.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SliderTrackProps = $props();

	const context = useSliderRootContext();

	const trackProps = $derived(
		mergeProps(
			{
				style: { position: 'relative' },
			},
			elementProps,
		),
	);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={sliderStateAttributesMapping}
	props={trackProps}
	{children}
/>
