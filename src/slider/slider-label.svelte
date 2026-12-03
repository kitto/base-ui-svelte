<!--
	Ported from mui/base-ui packages/react/src/slider/label/SliderLabel.tsx @ v1.9.0
-->
<script lang="ts">
	import { isHTMLElement } from '@floating-ui/utils/dom';
	import {
		focusElementWithVisible,
		getControlById,
		useLabel,
	} from '../base/react/internals/labelable-provider/useLabel.svelte.js';
	import { useSliderRootContext } from '../base/react/slider/root/SliderRootContext.js';
	import { sliderStateAttributesMapping } from '../base/react/slider/root/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SliderLabelProps } from './types.js';

	/**
	 * An accessible label that is automatically associated with the slider thumbs.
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
	}: SliderLabelProps = $props();

	// Keep label id derived from the root and ignore runtime `id` overrides from untyped consumers.
	const elementPropsWithoutId = $derived.by(() => {
		const rest: Record<string, unknown> = { ...elementProps };
		delete rest.id;
		return rest;
	});

	const context = useSliderRootContext();

	function focusControl(event: MouseEvent, controlId: string | undefined) {
		if (controlId) {
			const controlElement = getControlById(event.currentTarget as Element, controlId);
			if (isHTMLElement(controlElement)) {
				focusElementWithVisible(controlElement);
				return;
			}
		}

		const fallbackInputs = context.controlRef.current?.querySelectorAll('input[type="range"]');
		const fallbackInput = fallbackInputs?.length === 1 ? fallbackInputs[0] : null;
		if (isHTMLElement(fallbackInput)) {
			focusElementWithVisible(fallbackInput);
		}
	}

	const labelProps = useLabel(() => ({
		id: context.rootLabelId,
		setLabelId: context.setLabelId,
		focusControl,
	}));

	const labelElementProps = $derived(mergeProps(labelProps(), elementPropsWithoutId));
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	stateAttributesMapping={sliderStateAttributesMapping}
	props={labelElementProps}
	{children}
/>
