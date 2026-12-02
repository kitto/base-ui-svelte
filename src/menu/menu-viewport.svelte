<!-- Ported from mui/base-ui packages/react/src/menu/viewport/MenuViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import { useMenuPositionerContext } from '../base/react/menu/positioner/MenuPositionerContext.svelte.js';
	import {
		popupViewportStateMapping,
		usePopupViewport,
	} from '../base/react/utils/usePopupViewport.svelte.js';
	import PopupViewportContent from '../base/react/utils/PopupViewportContent.svelte';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuViewportProps, MenuViewportState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenuViewportProps = $props();

	const { store } = useMenuRootContext();
	const positioner = useMenuPositionerContext();

	const instantType = $derived(store.useState('instantType'));

	const viewport = usePopupViewport(() => ({
		store,
		side: positioner.side,
	}));

	const state: MenuViewportState = $derived({
		activationDirection: viewport.state.activationDirection,
		transitioning: viewport.state.transitioning,
		instant: instantType,
	});
</script>

{#snippet content()}
	<PopupViewportContent {viewport} {children} />
{/snippet}

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	stateAttributesMapping={popupViewportStateMapping}
	props={elementProps}
	children={content}
/>
