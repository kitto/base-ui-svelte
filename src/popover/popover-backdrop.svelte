<!-- Ported from mui/base-ui packages/react/src/popover/backdrop/PopoverBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverBackdropProps, PopoverBackdropState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: PopoverBackdropProps = $props();

	const store = usePopoverRootContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const openReason = $derived(store.useState('openChangeReason'));

	const state: PopoverBackdropState = $derived({
		open,
		transitionStatus,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !mounted,
			style: {
				pointerEvents: openReason === REASONS.triggerHover ? 'none' : undefined,
				userSelect: 'none',
				WebkitUserSelect: 'none',
			},
		},
		elementProps,
	)}
	{children}
/>
