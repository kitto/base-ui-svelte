<!-- Ported from mui/base-ui packages/react/src/combobox/group-label/ComboboxGroupLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useComboboxGroupContext } from '../base/react/combobox/group/ComboboxGroupContext.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxGroupLabelProps, ComboboxGroupLabelState } from './types.js';

	/**
	 * An accessible label that is automatically associated with its parent group.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		id: idProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxGroupLabelProps = $props();

	const uid = $props.id();

	const { setLabelId } = useComboboxGroupContext();

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	useIsoLayoutEffect(
		() => {
			const currentId = id;
			setLabelId(currentId);
			return () => {
				setLabelId((labelId) => (labelId === currentId ? undefined : labelId));
			};
		},
		() => [id, setLabelId],
	);

	const labelState: ComboboxGroupLabelState = {};
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={labelState}
	bind:ref
	props={mergeProps({ id, 'aria-hidden': true }, elementProps)}
	{children}
/>
