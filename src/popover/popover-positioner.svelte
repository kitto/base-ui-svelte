<!-- Ported from mui/base-ui packages/react/src/popover/positioner/PopoverPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { inertValue } from '../base/utils/inertValue.js';
	import FloatingNode from '../base/react/floating-ui-react/components/FloatingNode.svelte';
	import { useFloatingNodeId } from '../base/react/floating-ui-react/components/FloatingTree.svelte.js';
	import { usePopoverRootContext } from '../base/react/popover/root/PopoverRootContext.svelte.js';
	import { setPopoverPositionerContext } from '../base/react/popover/positioner/PopoverPositionerContext.svelte.js';
	import { usePopoverPortalContext } from '../base/react/popover/portal/PopoverPortalContext.svelte.js';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import InternalBackdrop from '../base/react/utils/InternalBackdrop.svelte';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { POPUP_COLLISION_AVOIDANCE } from '../base/react/internals/constants.js';
	import { useTriggerSwitchTransition } from '../base/react/internals/useTriggerSwitchTransition.svelte.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useAnchoredPopupScrollLock } from '../base/react/utils/useAnchoredPopupScrollLock.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PopoverPositionerProps, PopoverPositionerState } from './types.js';

	let {
		render,
		class: className,
		style,
		anchor,
		// `useAnchorPositioning` applies the same defaults to the undefined values; the names
		// remain destructured to exclude the props from `elementProps`.
		positionMethod,
		side,
		align,
		sideOffset,
		alignOffset,
		collisionBoundary = 'clipping-ancestors',
		collisionPadding,
		arrowPadding,
		sticky,
		disableAnchorTracking = false,
		collisionAvoidance = POPUP_COLLISION_AVOIDANCE,
		ref = $bindable(null),
		children,
		...elementProps
	}: PopoverPositionerProps = $props();

	const uid = $props.id();
	const store = usePopoverRootContext();
	const keepMounted = usePopoverPortalContext();
	const nodeId = useFloatingNodeId(undefined, `${uid}-node`);

	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const mounted = $derived(store.useState('mounted'));
	const open = $derived(store.useState('open'));
	const openReason = $derived(store.useState('openChangeReason'));
	const triggerElement = $derived(store.useState('activeTriggerElement'));
	const modal = $derived(store.useState('modal'));
	const openMethod = $derived(store.useState('openMethod'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const instantType = $derived(store.useState('instantType'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const adaptiveOrigin = $derived(store.useState('adaptiveOrigin'));

	const positioning = useAnchorPositioning(() => ({
		anchor,
		floatingRootContext,
		positionMethod,
		mounted,
		side,
		sideOffset,
		align,
		alignOffset,
		arrowPadding,
		collisionBoundary,
		collisionPadding,
		sticky,
		disableAnchorTracking,
		keepMounted: keepMounted(),
		nodeId,
		collisionAvoidance,
		adaptiveOrigin,
	}));

	const domReference = $derived(floatingRootContext.useState('domReferenceElement'));

	useTriggerSwitchTransition(() => ({
		store,
		domReference,
		positionerElement,
		open,
	}));

	const trueModalNonHover = $derived(modal === true && openReason !== REASONS.triggerHover);

	useAnchoredPopupScrollLock(
		() => open && trueModalNonHover,
		() => openMethod === 'touch',
		() => positionerElement,
		() => triggerElement,
	);

	const setPositionerElement = store.useStateSetter('positionerElement');

	const state: PopoverPositionerState = $derived({
		open,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
		instant: instantType,
	});

	setPopoverPositionerContext(positioning);
</script>

{#if mounted && trueModalNonHover}
	<InternalBackdrop inert={inertValue(!open)} cutout={triggerElement} />
{/if}
<FloatingNode id={nodeId}>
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
				inert: !open,
			}),
			elementProps,
		)}
		{children}
	/>
</FloatingNode>
