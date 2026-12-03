<!-- Ported from mui/base-ui packages/react/src/number-field/group/NumberFieldGroup.tsx @ v1.9.0 -->
<script lang="ts">
	import { useNumberFieldRootContext } from '../base/react/number-field/root/NumberFieldRootContext.js';
	import { stateAttributesMapping } from '../base/react/number-field/utils/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NumberFieldGroupProps } from './types.js';

	/**
	 * Groups the input with the increment and decrement buttons.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Number Field](https://base-ui.com/react/components/number-field)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NumberFieldGroupProps = $props();

	const context = useNumberFieldRootContext();
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={context.state}
	bind:ref
	{stateAttributesMapping}
	props={mergeProps({ role: 'group' }, elementProps)}
	{children}
/>
