<!--
	Ported from mui/base-ui packages/react/src/fieldset/legend/FieldsetLegend.tsx @ v1.9.0
-->
<script lang="ts">
	import { useFieldsetRootContext } from '../base/react/fieldset/root/FieldsetRootContext.js';
	import { useRegisteredLabelId } from '../base/react/utils/useRegisteredLabelId.svelte.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldsetLegendProps, FieldsetLegendState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: FieldsetLegendProps = $props();

	const uid = $props.id();

	const fieldset = useFieldsetRootContext();

	const id = useRegisteredLabelId(() => idProp ?? undefined, fieldset.setLegendId, uid);

	const state: FieldsetLegendState = $derived({
		disabled: fieldset.disabled,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={{ id: id(), ...elementProps }}
	{children}
/>
