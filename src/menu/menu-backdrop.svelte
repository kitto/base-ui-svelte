<!-- Ported from mui/base-ui packages/react/src/menu/backdrop/MenuBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useContextMenuRootContext } from '../base/react/context-menu/root/ContextMenuRootContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuBackdropProps, MenuBackdropState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenuBackdropProps = $props();

	const { store } = useMenuRootContext();
	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const lastOpenChangeReason = $derived(store.useState('lastOpenChangeReason'));

	const contextMenuContext = useContextMenuRootContext();

	const state: MenuBackdropState = $derived({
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
	refs={contextMenuContext?.backdropRef ? [contextMenuContext.backdropRef] : []}
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !mounted,
			style: {
				pointerEvents: lastOpenChangeReason === REASONS.triggerHover ? 'none' : undefined,
				userSelect: 'none',
				WebkitUserSelect: 'none',
			},
		},
		elementProps,
	)}
	{children}
/>
