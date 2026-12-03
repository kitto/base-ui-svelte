<!--
	Ported from mui/base-ui packages/react/src/field/label/FieldLabel.tsx @ v1.9.0
-->
<script lang="ts">
	import { error } from '../base/utils/error.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useLabel } from '../base/react/internals/labelable-provider/useLabel.svelte.js';
	import { useFieldItemContext } from '../base/react/field/item/FieldItemContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldLabelProps, FieldLabelState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		nativeLabel = true,
		children,
		...elementProps
	}: FieldLabelProps = $props();

	const uid = $props.id();

	const fieldRootContext = useFieldRootContext(false);
	const fieldItemContext = useFieldItemContext();
	const labelable = useLabelableContext();

	const state: FieldLabelState = $derived({
		...fieldRootContext.state,
		disabled: Boolean(fieldRootContext.disabled || fieldItemContext.disabled),
	});

	const labelRef: { current: HTMLElement | null } = { current: null };
	const labelProps = useLabel(
		() => ({
			id: labelable.labelId ?? idProp ?? undefined,
			native: nativeLabel,
		}),
		uid,
	);

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			const native = nativeLabel;
			if (!labelRef.current) {
				return;
			}

			const isLabelTag = labelRef.current.tagName === 'LABEL';

			if (native) {
				if (!isLabelTag) {
					const message =
						'<Field.Label> expected a <label> element because the `nativeLabel` prop is true. ' +
						'Rendering a non-<label> disables native label association, so `htmlFor` will not ' +
						'work. Use a real <label> in the `render` prop, or set `nativeLabel` to `false`.';
					error(message);
				}
			} else if (isLabelTag) {
				const message =
					'<Field.Label> expected a non-<label> element because the `nativeLabel` prop is false. ' +
					'Rendering a <label> assumes native label behavior while Base UI treats it as ' +
					'non-native, which can cause unexpected pointer behavior. Use a non-<label> in the ' +
					'`render` prop, or set `nativeLabel` to `true`.';
				error(message);
			}
		});
	}
</script>

<RenderElement
	tag="label"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[labelRef]}
	stateAttributesMapping={fieldValidityMapping}
	props={mergeProps(labelProps(), elementProps)}
	{children}
/>
