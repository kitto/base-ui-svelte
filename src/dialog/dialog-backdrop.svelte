<!-- Ported from mui/base-ui packages/react/src/dialog/backdrop/DialogBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogBackdropProps, DialogBackdropState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		forceRender = false,
		children,
		...elementProps
	}: DialogBackdropProps = $props();

	const store = useDialogRootContext();

	const open = $derived(store.useState('open'));
	const nested = $derived(store.useState('nested'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const state: DialogBackdropState = $derived({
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
	refs={[store.context.backdropRef]}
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
	enabled={forceRender || !nested}
	{children}
/>
