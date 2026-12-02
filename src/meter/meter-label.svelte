<!-- Ported from mui/base-ui packages/react/src/meter/label/MeterLabel.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useRegisteredLabelId } from '../base/react/utils/useRegisteredLabelId.svelte.js';
	import { useMeterRootContext } from '../base/react/meter/root/MeterRootContext.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MeterLabelProps, MeterLabelState } from './types.js';

	/**
	 * An accessible label for the meter.
	 * Renders a `<span>` element.
	 *
	 * Documentation: [Base UI Meter](https://base-ui.com/react/components/meter)
	 */
	let {
		render,
		class: className,
		style,
		id: idProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: MeterLabelProps = $props();

	const uid = $props.id();

	const context = useMeterRootContext();

	const id = useRegisteredLabelId(() => idProp ?? undefined, context.setLabelId, uid);

	const state: MeterLabelState = EMPTY_OBJECT;
</script>

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	props={mergeProps({ id: id(), role: 'presentation' }, elementProps)}
	{children}
/>
