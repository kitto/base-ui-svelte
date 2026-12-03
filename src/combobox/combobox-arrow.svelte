<!-- Ported from mui/base-ui packages/react/src/combobox/arrow/ComboboxArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxPositionerContext } from '../base/react/combobox/positioner/ComboboxPositionerContext.js';
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxArrowProps, ComboboxArrowState } from './types.js';

	/**
	 * Displays an element positioned against the anchor.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxArrowProps = $props();

	const store = useComboboxRootContext();
	const positioner = useComboboxPositionerContext();

	const open = $derived(store.useState('open'));

	const arrowState: ComboboxArrowState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		uncentered: positioner.arrowUncentered,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={arrowState}
	bind:ref
	refs={[positioner.arrowRef as { current: HTMLElement | null }]}
	stateAttributesMapping={popupStateMapping}
	props={mergeProps({ style: positioner.arrowStyles, 'aria-hidden': true }, elementProps)}
	{children}
/>
