<!-- Ported from mui/base-ui packages/react/src/tooltip/positioner/TooltipPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { useTooltipRootContext } from '../base/react/tooltip/root/TooltipRootContext.svelte.js';
	import { setTooltipPositionerContext } from '../base/react/tooltip/positioner/TooltipPositionerContext.svelte.js';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import { useTooltipPortalContext } from '../base/react/tooltip/portal/TooltipPortalContext.svelte.js';
	import { POPUP_COLLISION_AVOIDANCE } from '../base/react/internals/constants.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { TooltipPositionerProps, TooltipPositionerState } from './types.js';

	let {
		render,
		class: className,
		anchor,
		positionMethod = 'absolute',
		side = 'top',
		align = 'center',
		sideOffset = 0,
		alignOffset = 0,
		collisionBoundary = 'clipping-ancestors',
		collisionPadding = 5,
		arrowPadding = 5,
		sticky = false,
		disableAnchorTracking = false,
		collisionAvoidance = POPUP_COLLISION_AVOIDANCE,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: TooltipPositionerProps = $props();

	const store = useTooltipRootContext();
	const keepMounted = useTooltipPortalContext();

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const trackCursorAxis = $derived(store.useState('trackCursorAxis'));
	const disableHoverablePopup = $derived(store.useState('disableHoverablePopup'));
	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const instantType = $derived(store.useState('instantType'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const adaptiveOrigin = $derived(store.useState('adaptiveOrigin'));

	const positioning = useAnchorPositioning(() => ({
		anchor,
		positionMethod,
		floatingRootContext,
		mounted,
		side,
		sideOffset,
		align,
		alignOffset,
		collisionBoundary,
		collisionPadding,
		sticky,
		arrowPadding,
		disableAnchorTracking,
		keepMounted: keepMounted(),
		collisionAvoidance,
		adaptiveOrigin,
	}));

	const state: TooltipPositionerState = $derived({
		open,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
		instant: trackCursorAxis !== 'none' ? 'tracking-cursor' : instantType,
	});

	const setPositionerElement = store.useStateSetter('positionerElement');

	setTooltipPositionerContext(positioning);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[setPositionerElement]}
	stateAttributesMapping={popupStateMapping}
	props={mergeProps(
		...getPositionerProps({
			styles: positioning.positionerStyles,
			transitionStatus,
			hidden: !mounted,
			inert: !open || trackCursorAxis === 'both' || disableHoverablePopup,
		}),
		elementProps,
	)}
	{children}
/>
