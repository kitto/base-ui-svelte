<!-- Ported from mui/base-ui packages/react/src/select/arrow/SelectArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSelectPositionerContext } from '../base/react/select/positioner/SelectPositionerContext.js';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectArrowProps, SelectArrowState } from './types.js';

	/**
	 * Displays an element positioned against the select popup anchor.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectArrowProps = $props();

	const store = useSelectRootContext();
	const positioner = useSelectPositionerContext();

	const open = $derived(store.useState('open'));

	const arrowState: SelectArrowState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		uncentered: positioner.arrowUncentered,
	});
</script>

{#if !positioner.alignItemWithTriggerActive}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={arrowState}
		bind:ref
		refs={[positioner.arrowRef as { current: HTMLElement | null }]}
		stateAttributesMapping={popupTransitionStateMapping}
		props={mergeProps({ style: positioner.arrowStyles, 'aria-hidden': true }, elementProps)}
		{children}
	/>
{/if}
