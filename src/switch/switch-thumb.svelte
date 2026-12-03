<!-- Ported from mui/base-ui packages/react/src/switch/thumb/SwitchThumb.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSwitchRootContext } from '../base/react/switch/root/SwitchRootContext.js';
	import { stateAttributesMapping } from '../base/react/switch/stateAttributesMapping.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SwitchThumbProps, SwitchThumbState } from './types.js';

	/**
	 * The movable part of the switch that indicates whether the switch is on or off.
	 * Renders a `<span>`.
	 *
	 * Documentation: [Base UI Switch](https://base-ui.com/react/components/switch)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SwitchThumbProps = $props();

	const context = useSwitchRootContext();
	const state: SwitchThumbState = $derived({ ...context });
</script>

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	{stateAttributesMapping}
	props={elementProps}
	{children}
/>
