<!-- Ported from mui/base-ui packages/react/src/navigation-menu/arrow/NavigationMenuArrow.tsx @ v1.9.0 -->
<script lang="ts">
	import { useNavigationMenuRootContext } from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuPositionerContext } from '../base/react/navigation-menu/positioner/NavigationMenuPositionerContext.svelte.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { getDisabledMountTransitionStyles } from '../base/react/internals/getDisabledMountTransitionStyles.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuArrowProps, NavigationMenuArrowState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuArrowProps = $props();

	const root = useNavigationMenuRootContext();
	const positioner = useNavigationMenuPositionerContext();

	const arrowState: NavigationMenuArrowState = $derived({
		open: root.open,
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
	props={mergeProps(
		{ style: positioner.arrowStyles, 'aria-hidden': true },
		getDisabledMountTransitionStyles(root.transitionStatus),
		elementProps,
	)}
	{children}
/>
