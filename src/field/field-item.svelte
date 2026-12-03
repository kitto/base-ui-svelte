<!--
	Ported from mui/base-ui packages/react/src/field/item/FieldItem.tsx @ v1.9.0
	Svelte: the labelable provider is a hook, called first so the item's control and label share it.
-->
<script lang="ts">
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { setFieldItemContext } from '../base/react/field/item/FieldItemContext.js';
	import { useLabelableProvider } from '../base/react/internals/labelable-provider/LabelableProvider.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldItemProps, FieldItemState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled: disabledProp = false,
		children,
		...elementProps
	}: FieldItemProps = $props();

	const uid = $props.id();

	useLabelableProvider(uid);

	const field = useFieldRootContext(false);

	const disabled = $derived(Boolean(field.disabled || disabledProp));
	const state: FieldItemState = $derived({ ...field.state, disabled });

	setFieldItemContext({
		get disabled() {
			return disabled;
		},
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	stateAttributesMapping={fieldValidityMapping}
	props={elementProps}
	{children}
/>
