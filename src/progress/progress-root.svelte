<!-- Ported from mui/base-ui packages/react/src/progress/root/ProgressRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import { visuallyHidden } from '../base/utils/visuallyHidden.js';
	import { clamp } from '../base/utils/clamp.js';
	import { valueToPercent } from '../base/react/utils/valueToPercent.js';
	import { setProgressRootContext } from '../base/react/progress/root/ProgressRootContext.js';
	import { progressStateAttributesMapping } from '../base/react/progress/root/stateAttributesMapping.js';
	import type { SetStateAction } from '../base/shims/react.js';
	import { formatNumber } from '../internal/format-number.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ProgressRootProps, ProgressRootState, ProgressStatus } from './types.js';

	/**
	 * Groups all parts of the progress bar and provides the task completion status to screen readers.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Progress](https://base-ui.com/react/components/progress)
	 */
	let {
		format,
		getAriaValueText,
		locale,
		max = 100,
		min = 0,
		value,
		render,
		class: className,
		children,
		style,
		ref = $bindable(null),
		...elementProps
	}: ProgressRootProps = $props();

	let labelId = $state<string | undefined>();

	function setLabelId(action: SetStateAction<string | undefined>) {
		labelId = typeof action === 'function' ? action(labelId) : action;
	}

	// `value === null` (or any non-finite value) keeps Progress indeterminate. Otherwise compute a
	// single clamped value and normalized percentage so completion status, `aria-valuenow`, the
	// formatted text, the default `aria-valuetext`, and the indicator width all stay in sync for any
	// `min`/`max` (not just the default 0–100).
	const computed = $derived.by(() => {
		let status: ProgressStatus = 'indeterminate';
		let percentageValue: number | null = null;
		let clampedValue: number | null = null;
		let formattedValue = '';
		let defaultAriaValueText = 'indeterminate progress';

		if (value != null && Number.isFinite(value)) {
			const rawPercentage = valueToPercent(value, min, max);
			percentageValue = clamp(Number.isNaN(rawPercentage) ? 0 : rawPercentage, 0, 100);
			clampedValue = clamp(value, min, max);
			status = clampedValue === max ? 'complete' : 'progressing';
			formattedValue = format
				? formatNumber(clampedValue, locale, format)
				: formatNumber(percentageValue / 100, locale, { style: 'percent' });
			defaultAriaValueText = formattedValue;
		}

		return { status, percentageValue, clampedValue, formattedValue, defaultAriaValueText };
	});

	// Not `state`: a local of that name makes `$state` read as a store.
	const rootState: ProgressRootState = $derived({ status: computed.status });

	setProgressRootContext({
		get formattedValue() {
			return computed.formattedValue;
		},
		get percentageValue() {
			return computed.percentageValue;
		},
		setLabelId,
		get state() {
			return rootState;
		},
		get value() {
			return value;
		},
	});

	const defaultProps = $derived({
		'aria-labelledby': labelId,
		'aria-valuemax': max,
		'aria-valuemin': min,
		'aria-valuenow': computed.clampedValue ?? undefined,
		'aria-valuetext': getAriaValueText
			? getAriaValueText(computed.formattedValue, value)
			: computed.defaultAriaValueText,
		role: 'progressbar',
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
	stateAttributesMapping={progressStateAttributesMapping}
	props={mergeProps(defaultProps, elementProps)}
	children={content}
/>
