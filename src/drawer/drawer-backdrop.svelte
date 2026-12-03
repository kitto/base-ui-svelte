<!-- Ported from mui/base-ui packages/react/src/drawer/backdrop/DrawerBackdrop.tsx @ v1.9.0 -->
<script lang="ts">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { popupTransitionStateMapping } from '../base/react/utils/popupStateMapping.js';
	import * as DrawerBackdropCssVars from '../base/react/drawer/backdrop/DrawerBackdropCssVars.js';
	import * as DrawerPopupCssVars from '../base/react/drawer/popup/DrawerPopupCssVars.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DrawerBackdropProps, DrawerBackdropState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		forceRender = false,
		children,
		...elementProps
	}: DrawerBackdropProps = $props();

	const store = useDialogRootContext();

	const open = $derived(store.useState('open'));
	const nested = $derived(store.useState('nested'));
	const mounted = $derived(store.useState('mounted'));
	const transitionStatus = $derived(store.useState('transitionStatus'));

	const partState: DrawerBackdropState = $derived({
		open,
		transitionStatus,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[store.context.backdropRef]}
	stateAttributesMapping={popupTransitionStateMapping}
	props={mergeProps(
		{
			role: 'presentation',
			hidden: !mounted,
			style: {
				pointerEvents: !open ? 'none' : undefined,
				userSelect: 'none',
				WebkitUserSelect: 'none',
				[DrawerBackdropCssVars.swipeProgress]: '0',
				[DrawerPopupCssVars.swipeStrength]: '1',
			},
		},
		elementProps,
	)}
	enabled={forceRender || !nested}
	{children}
/>
