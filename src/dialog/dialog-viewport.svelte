<!-- Ported from mui/base-ui packages/react/src/dialog/viewport/DialogViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { useDialogPortalContext } from '../base/react/dialog/portal/DialogPortalContext.svelte.js';
	import { dialogStateAttributesMapping } from '../base/react/dialog/utils/stateAttributesMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogViewportProps, DialogViewportState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: DialogViewportProps = $props();

	const keepMounted = useDialogPortalContext();
	const store = useDialogRootContext();

	const open = $derived(store.useState('open'));
	const nested = $derived(store.useState('nested'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const nestedOpenDialogCount = $derived(store.useState('nestedOpenDialogCount'));
	const mounted = $derived(store.useState('mounted'));

	const setViewportElement = store.useStateSetter('viewportElement');

	const nestedDialogOpen = $derived(nestedOpenDialogCount > 0);

	const state: DialogViewportState = $derived({
		open,
		nested,
		transitionStatus,
		nestedDialogOpen,
	});

	const shouldRender = $derived(keepMounted() || mounted);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[setViewportElement]}
	stateAttributesMapping={dialogStateAttributesMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !mounted,
			style: {
				pointerEvents: !open ? 'none' : undefined,
			},
		},
		elementProps,
	)}
	enabled={shouldRender}
	{children}
/>
