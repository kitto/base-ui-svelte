<!-- Ported from mui/base-ui packages/react/src/select/group-label/SelectGroupLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useSelectGroupContext } from '../base/react/select/group/SelectGroupContext.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectGroupLabelProps, SelectGroupLabelState } from './types.js';

	/**
	 * A text label of the select group.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		id: idProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectGroupLabelProps = $props();

	const uid = $props.id();

	const { setLabelId } = useSelectGroupContext();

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

	const labelState: SelectGroupLabelState = {};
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
