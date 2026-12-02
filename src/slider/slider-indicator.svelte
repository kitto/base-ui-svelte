<!--
	Ported from mui/base-ui packages/react/src/slider/indicator/SliderIndicator.tsx @ v1.9.0
	Svelte: React's `useIsHydrating` has no counterpart; the indicator treats the render before
	mount as hydrating, as `PrehydrationScript` does.
-->
<script lang="ts" module>
	function getIndicatorStyles(
		vertical: boolean,
		range: boolean,
		inset: boolean,
		start: number | undefined,
		end: number | undefined,
		forceHidden: boolean,
	): Record<string, unknown> {
		const styles: Record<string, unknown> = {
			visibility:
				forceHidden || (inset && (start === undefined || (range && end === undefined)))
					? 'hidden'
					: undefined,
			position: vertical ? 'absolute' : 'relative',
			[vertical ? 'width' : 'height']: 'inherit',
		};

		let startValue: string = `${start ?? 0}%`;
		let sizeValue: string = `${(end ?? 0) - (start ?? 0)}%`;

		if (inset) {
			styles['--start-position'] = startValue;
			startValue = 'var(--start-position)';

			if (range) {
				styles['--relative-size'] = sizeValue;
				sizeValue = 'var(--relative-size)';
			}
		}

		styles[vertical ? 'bottom' : 'insetInlineStart'] = range ? startValue : 0;
		styles[vertical ? 'height' : 'width'] = range ? sizeValue : startValue;

		return styles;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { valueToPercent } from '../base/react/utils/valueToPercent.js';
	import { useSliderRootContext } from '../base/react/slider/root/SliderRootContext.js';
	import { sliderStateAttributesMapping } from '../base/react/slider/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SliderIndicatorProps } from './types.js';

	/**
	 * Visualizes the current value of the slider.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Slider](https://base-ui.com/react/components/slider)
	 */
	let {
		render,
		class: className,
		style: styleProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: SliderIndicatorProps = $props();

	const context = useSliderRootContext();

	let isHydrating = $state(true);

	onMount(() => {
		isHydrating = false;
	});

	const indicatorStyle = $derived.by(() => {
		const { indicatorPosition, inset, max, min, orientation, renderBeforeHydration, values } =
			context;
		const vertical = orientation === 'vertical';
		const range = values.length > 1;

		return getIndicatorStyles(
			vertical,
			range,
			inset,
			inset ? indicatorPosition[0] : valueToPercent(values[0], min, max),
			inset ? indicatorPosition[1] : valueToPercent(values[values.length - 1], min, max),
			inset && renderBeforeHydration && isHydrating,
		);
	});

	const indicatorProps = $derived(
		mergeProps(
			{
				'data-base-ui-slider-indicator': context.renderBeforeHydration ? '' : undefined,
				style: indicatorStyle,
			},
			elementProps,
		),
	);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	style={styleProp}
	state={context.state}
	bind:ref
	stateAttributesMapping={sliderStateAttributesMapping}
	props={indicatorProps}
	{children}
/>
