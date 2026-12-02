<!-- Ported from mui/base-ui packages/react/src/preview-card/positioner/PreviewCardPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import FloatingNode from '../base/react/floating-ui-react/components/FloatingNode.svelte';
	import { useFloatingNodeId } from '../base/react/floating-ui-react/components/FloatingTree.svelte.js';
	import { usePreviewCardRootContext } from '../base/react/preview-card/root/PreviewCardContext.svelte.js';
	import { setPreviewCardPositionerContext } from '../base/react/preview-card/positioner/PreviewCardPositionerContext.svelte.js';
	import { usePreviewCardPortalContext } from '../base/react/preview-card/portal/PreviewCardPortalContext.svelte.js';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import { POPUP_COLLISION_AVOIDANCE } from '../base/react/internals/constants.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { createInlineMiddleware } from '../base/react/utils/popups/inlineRect.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { PreviewCardPositionerProps, PreviewCardPositionerState } from './types.js';

	let {
		render,
		class: className,
		anchor,
		positionMethod = 'absolute',
		side = 'bottom',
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
	}: PreviewCardPositionerProps = $props();

	const uid = $props.id();
	const store = usePreviewCardRootContext();
	const keepMounted = usePreviewCardPortalContext();
	const nodeId = useFloatingNodeId(undefined, `${uid}-node`);

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const instantType = $derived(store.useState('instantType'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const adaptiveOrigin = $derived(store.useState('adaptiveOrigin'));
	const inline = createInlineMiddleware(store.context.inlineRectCoordsRef);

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
		inline,
	}));

	useIsoLayoutEffect(
		() => {
			if (open && mounted) {
				positioning.update();
			}
		},
		() => [open, mounted],
	);

	const state: PreviewCardPositionerState = $derived({
		open,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
		instant: instantType,
	});

	const setPositionerElement = store.useStateSetter('positionerElement');

	setPreviewCardPositionerContext(positioning);
</script>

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
