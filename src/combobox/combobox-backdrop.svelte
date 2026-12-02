<!-- Ported from mui/base-ui packages/react/src/combobox/backdrop/ComboboxBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { useComboboxRootContext } from '../base/react/combobox/root/ComboboxRootContext.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxBackdropProps, ComboboxBackdropState } from './types.js';

	/**
	 * An overlay displayed beneath the popup.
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
	}: ComboboxBackdropProps = $props();

	const store = useComboboxRootContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const backdropState: ComboboxBackdropState = $derived({
		open,
		transitionStatus,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={backdropState}
	bind:ref
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !mounted,
			style: {
				userSelect: 'none',
				WebkitUserSelect: 'none',
			},
		},
		elementProps,
	)}
	{children}
/>
