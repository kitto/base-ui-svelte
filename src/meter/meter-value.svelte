<!-- Ported from mui/base-ui packages/react/src/meter/value/MeterValue.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useMeterRootContext } from '../base/react/meter/root/MeterRootContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MeterValueProps, MeterValueState } from './types.js';

	/**
	 * A text element displaying the current value.
	 * Renders a `<span>` element.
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
	}: MeterValueProps = $props();

	const context = useMeterRootContext();

	const state: MeterValueState = EMPTY_OBJECT;
</script>

{#snippet content()}
	{#if children}
		{@render children(context.formattedValue, context.value)}
	{:else}
		{context.formattedValue}
	{/if}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={mergeProps({ 'aria-hidden': true }, elementProps)}
	children={content}
/>
