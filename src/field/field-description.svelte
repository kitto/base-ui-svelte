<!--
	Ported from mui/base-ui packages/react/src/field/description/FieldDescription.tsx @ v1.9.0
-->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useFieldItemContext } from '../base/react/field/item/FieldItemContext.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldDescriptionProps, FieldDescriptionState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: FieldDescriptionProps = $props();

	const uid = $props.id();
	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const fieldRootContext = useFieldRootContext(false);
	const fieldItemContext = useFieldItemContext();
	const { setMessageIds } = useLabelableContext();

	const state: FieldDescriptionState = $derived({
		...fieldRootContext.state,
		disabled: Boolean(fieldRootContext.disabled || fieldItemContext.disabled),
	});

	useIsoLayoutEffect(
		() => {
			const current = id;
			if (!current) {
				return undefined;
			}

			setMessageIds((v) => v.concat(current));

			return () => {
				setMessageIds((v) => v.filter((item) => item !== current));
			};
		},
		() => [id, setMessageIds],
	);
</script>

<RenderElement
	tag="p"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	stateAttributesMapping={fieldValidityMapping}
	props={{ id, ...elementProps }}
	{children}
/>
