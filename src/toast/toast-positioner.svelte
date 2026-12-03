<!-- Ported from mui/base-ui packages/react/src/toast/positioner/ToastPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { isElement } from '@floating-ui/utils/dom';
	import { EMPTY_OBJECT, NOOP } from '../base/utils/empty.js';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import { POPUP_COLLISION_AVOIDANCE } from '../base/react/internals/constants.js';
	import { setToastPositionerContext } from '../base/react/toast/positioner/ToastPositionerContext.svelte.js';
	import { useFloatingRootContext } from '../base/react/floating-ui-react/hooks/useFloatingRootContext.svelte.js';
	import { useToastProviderContext } from '../base/react/toast/provider/ToastProviderContext.svelte.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import * as ToastRootCssVars from '../base/react/toast/root/ToastRootCssVars.js';
	import type { ToastManagerPositionerProps } from '../base/react/toast/useToastManager.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastPositionerProps, ToastPositionerState } from './types.js';

	let {
		toast,
		render,
		class: className,
		style,
		ref = $bindable(null),
		anchor: anchorProp,
		positionMethod,
		side,
		align,
		sideOffset,
		alignOffset,
		collisionBoundary,
		collisionPadding,
		arrowPadding,
		sticky,
		disableAnchorTracking,
		collisionAvoidance,
		children,
		...elementProps
	}: ToastPositionerProps = $props();

	const uid = $props.id();
	const store = useToastProviderContext();

	const positionerProps = $derived(
		(toast.positionerProps ?? EMPTY_OBJECT) as ToastManagerPositionerProps,
	);

	let positionerElement = $state<HTMLDivElement | null>(null);

	function setPositionerElement(element: HTMLElement | null) {
		positionerElement = element as HTMLDivElement | null;
	}

	const domIndex = $derived(store.useState('toastIndex', toast.id));
	const visibleIndex = $derived(store.useState('toastVisibleIndex', toast.id));

	const anchor = $derived.by(() => {
		const resolved = anchorProp === undefined ? positionerProps.anchor : anchorProp;
		return isElement(resolved) ? resolved : null;
	});

	const floatingRootContext = useFloatingRootContext(
		() => ({
			open: true,
			onOpenChange: NOOP,
			elements: {
				floating: positionerElement,
				reference: anchor,
			},
		}),
		`${uid}-floating`,
	);

	const positioning = useAnchorPositioning(() => ({
		anchor,
		positionMethod: positionMethod ?? positionerProps.positionMethod ?? 'absolute',
		floatingRootContext,
		mounted: true,
		side: side ?? positionerProps.side ?? 'top',
		sideOffset: sideOffset ?? positionerProps.sideOffset ?? 0,
		align: align ?? positionerProps.align ?? 'center',
		alignOffset: alignOffset ?? positionerProps.alignOffset ?? 0,
		collisionBoundary:
			collisionBoundary ?? positionerProps.collisionBoundary ?? 'clipping-ancestors',
		collisionPadding: collisionPadding ?? positionerProps.collisionPadding ?? 5,
		sticky: sticky ?? positionerProps.sticky ?? false,
		arrowPadding: arrowPadding ?? positionerProps.arrowPadding ?? 5,
		disableAnchorTracking: disableAnchorTracking ?? positionerProps.disableAnchorTracking ?? false,
		keepMounted: true,
		collisionAvoidance:
			collisionAvoidance ?? positionerProps.collisionAvoidance ?? POPUP_COLLISION_AVOIDANCE,
	}));

	const partState: ToastPositionerState = $derived({
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
	});

	setToastPositionerContext(positioning);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={partState}
	bind:ref
	refs={[setPositionerElement]}
	stateAttributesMapping={popupStateMapping}
	props={mergeProps(
		...getPositionerProps({
			styles: {
				...positioning.positionerStyles,
				[ToastRootCssVars.index]: toast.transitionStatus === 'ending' ? domIndex : visibleIndex,
			},
			transitionStatus: toast.transitionStatus,
		}),
		elementProps,
	)}
	{children}
/>
