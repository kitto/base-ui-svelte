<!-- Ported from mui/base-ui packages/react/src/meter/root/MeterRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { visuallyHidden } from '../base/utils/visuallyHidden.js';
	import { clamp } from '../base/utils/clamp.js';
	import { valueToPercent } from '../base/react/utils/valueToPercent.js';
	import { setMeterRootContext } from '../base/react/meter/root/MeterRootContext.js';
	import type { SetStateAction } from '../base/shims/react.js';
	import { formatNumber } from '../internal/format-number.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MeterRootProps, MeterRootState } from './types.js';

	/**
	 * Groups all parts of the meter and provides the value for screen readers.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Meter](https://base-ui.com/react/components/meter)
	 */
	let {
		format,
		getAriaValueText,
		locale,
		max = 100,
		min = 0,
		value: valueProp,
		render,
		class: className,
		children,
		style,
		ref = $bindable(null),
		...elementProps
	}: MeterRootProps = $props();

	// Not `state`: a local of that name makes `$state` read as a store.
	const rootState: MeterRootState = EMPTY_OBJECT;

	let labelId = $state<string | undefined>();

	function setLabelId(action: SetStateAction<string | undefined>) {
		labelId = typeof action === 'function' ? action(labelId) : action;
	}

	// `clamp` handles infinity, but NaN needs an explicit fallback before normalizing range outputs.
	const percentageValue = $derived.by(() => {
		const rawPercentage = valueToPercent(valueProp, min, max);
		return clamp(Number.isNaN(rawPercentage) ? 0 : rawPercentage, 0, 100);
	});
	const clampedValue = $derived(clamp(Number.isNaN(valueProp) ? min : valueProp, min, max));

	// Format the clamped value so visible and accessible text stay in sync with `aria-valuenow` and
	// the indicator fill. The raw value remains available as the second `getAriaValueText` argument.
	const formattedValue = $derived(
		format
			? formatNumber(clampedValue, locale, format)
			: formatNumber(percentageValue / 100, locale, { style: 'percent' }),
	);

	const ariaValuetext = $derived(
		getAriaValueText ? getAriaValueText(formattedValue, valueProp) : formattedValue,
	);

	setMeterRootContext({
		get formattedValue() {
			return formattedValue;
		},
		get percentageValue() {
			return percentageValue;
		},
		setLabelId,
		get value() {
			return valueProp;
		},
	});

	const defaultProps = $derived({
		'aria-labelledby': labelId,
		'aria-valuemax': max,
		'aria-valuemin': min,
		'aria-valuenow': clampedValue,
		'aria-valuetext': ariaValuetext,
		role: 'meter',
	});

	const hiddenStyle = styleToString(visuallyHidden);
</script>

{#snippet content()}
	{@render children?.()}
	<!-- force NVDA to read the label https://github.com/mui/base-ui/issues/4184 -->
	<span role="presentation" style={hiddenStyle}>x</span>
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	props={mergeProps(defaultProps, elementProps)}
	children={content}
/>
