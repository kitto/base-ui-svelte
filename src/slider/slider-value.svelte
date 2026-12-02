<!--
	Ported from mui/base-ui packages/react/src/slider/value/SliderValue.tsx @ v1.9.0
-->
<script lang="ts">
	import { formatNumber } from '../base/utils/formatNumber.js';
	import { useSliderRootContext } from '../base/react/slider/root/SliderRootContext.js';
	import { sliderStateAttributesMapping } from '../base/react/slider/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SliderValueProps } from './types.js';

	/**
	 * Displays the current value of the slider as text.
	 * Renders an `<output>` element.
	 *
	 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
	 */
	let {
		'aria-live': ariaLive = 'off',
		render,
		class: className,
		children,
		style,
		ref = $bindable(null),
		...elementProps
	}: SliderValueProps = $props();

	const context = useSliderRootContext();

	const outputFor = $derived(
		Array.from(context.thumbMap.values(), ({ inputId }) => inputId)
			.join(' ')
			.trim() || undefined,
	);

	const formattedValues = $derived(
		context.values.map((v) => formatNumber(v, context.locale, context.format)),
	);

	const defaultDisplayValue = $derived(formattedValues.join(' – '));

	const valueProps = $derived(
		mergeProps(
			{
				// off by default because it will keep announcing when the slider is being dragged
				// and also when the value is changing (but not yet committed)
				'aria-live': ariaLive,
				for: outputFor,
			},
			elementProps,
		),
	);
</script>

{#snippet content()}
	{#if typeof children === 'function'}
		{@render children(formattedValues, context.values)}
	{:else}
		{defaultDisplayValue}
	{/if}
{/snippet}

<RenderElement
	tag="output"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={sliderStateAttributesMapping}
	props={valueProps}
	children={content}
/>
