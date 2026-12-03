<!-- Ported from mui/base-ui packages/react/src/meter/track/MeterTrack.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MeterTrackProps, MeterTrackState } from './types.js';

	/**
	 * Contains the meter indicator and represents the entire range of the meter.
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
	}: MeterTrackProps = $props();

	const state: MeterTrackState = EMPTY_OBJECT;
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={elementProps}
	{children}
/>
