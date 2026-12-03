<!-- Ported from mui/base-ui packages/react/src/select/backdrop/SelectBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectBackdropProps, SelectBackdropState } from './types.js';

	/**
	 * An overlay displayed beneath the menu popup.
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
	}: SelectBackdropProps = $props();

	const store = useSelectRootContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const backdropState: SelectBackdropState = $derived({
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
