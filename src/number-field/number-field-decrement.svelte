<!-- Ported from mui/base-ui packages/react/src/number-field/decrement/NumberFieldDecrement.tsx @ v1.9.0 -->
<script lang="ts">
	import { useNumberFieldStepperButton } from '../base/react/number-field/root/useNumberFieldStepperButton.svelte.js';
	import { stateAttributesMapping } from '../base/react/number-field/utils/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NumberFieldDecrementProps } from './types.js';

	/**
	 * A stepper button that decreases the field value when clicked.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Number Field](https://base-ui.com/react/components/number-field)
	 */
	let {
		render,
		class: className,
		disabled = false,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NumberFieldDecrementProps = $props();

	const stepper = useNumberFieldStepperButton(() => ({ disabled, nativeButton }), false);
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={stepper.state}
	bind:ref
	refs={[stepper.buttonRef]}
	{stateAttributesMapping}
	props={mergeProps(stepper.props, elementProps, stepper.getButtonProps)}
	{children}
/>
