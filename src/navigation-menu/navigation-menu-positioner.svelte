<!-- Ported from mui/base-ui packages/react/src/navigation-menu/positioner/NavigationMenuPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { flushSync, untrack } from 'svelte';
	import { addEventListener } from '../base/utils/addEventListener.js';
	import { mergeCleanups } from '../base/utils/mergeCleanups.js';
	import { ownerWindow } from '../base/utils/owner.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import {
		disableFocusInside,
		enableFocusInside,
		isOutsideEvent,
	} from '../base/react/floating-ui-react/utils.js';
	import { getEmptyRootContext } from '../base/react/floating-ui-react/utils/getEmptyRootContext.js';
	import {
		useNavigationMenuRootContext,
		useNavigationMenuTreeContext,
	} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuPortalContext } from '../base/react/navigation-menu/portal/NavigationMenuPortalContext.svelte.js';
	import { useNavigationMenuAnchorPositioning } from '../base/react/navigation-menu/utils/useNavigationMenuAnchorPositioning.svelte.js';
	import { setNavigationMenuPositionerContext } from '../base/react/navigation-menu/positioner/NavigationMenuPositionerContext.svelte.js';
	import {
		DROPDOWN_COLLISION_AVOIDANCE,
		POPUP_COLLISION_AVOIDANCE,
	} from '../base/react/internals/constants.js';
	import { adaptiveOrigin } from '../base/react/utils/adaptiveOriginMiddleware.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuPositionerProps, NavigationMenuPositionerState } from './types.js';

	const EMPTY_ROOT_CONTEXT = getEmptyRootContext();

	const root = useNavigationMenuRootContext();

	let {
		render,
		class: className,
		style,
		anchor,
		positionMethod = 'absolute',
		side = 'bottom',
		align = 'center',
		sideOffset = 0,
		alignOffset = 0,
		collisionBoundary = 'clipping-ancestors',
		collisionPadding = 5,
		collisionAvoidance = root.nested ? POPUP_COLLISION_AVOIDANCE : DROPDOWN_COLLISION_AVOIDANCE,
		arrowPadding = 5,
		sticky = false,
		disableAnchorTracking = false,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuPositionerProps = $props();

	const keepMounted = useNavigationMenuPortalContext();
	const getNodeId = useNavigationMenuTreeContext();

	const initialInstantTimeout = useTimeout();
	const resizeTimeout = useTimeout();

	// When the menu is initially open, disable the positioner's transition for one frame
	// so a default value does not animate in from the unpositioned portal state.
	let instant = $state(untrack(() => root.open));
	let needsInitialInstantReset = untrack(() => root.open);

	const positionerElement = $derived(root.positionerElement);

	// https://codesandbox.io/s/tabbable-portal-f4tng?file=/src/TabbablePortal.tsx
	$effect(() => {
		const element = positionerElement;
		if (!element) {
			return undefined;
		}

		// Make sure elements inside the portal element are tabbable only when the
		// portal has already been focused, either by tabbing into a focus trap
		// element outside or using the mouse.
		function onFocus(event: FocusEvent) {
			if (element && isOutsideEvent(event)) {
				const focusing = event.type === 'focusin';
				const manageFocus = focusing ? enableFocusInside : disableFocusInside;
				manageFocus(element);
			}
		}

		// Listen to the event on the capture phase so they run before the focus
		// trap elements onFocus prop is called.
		return mergeCleanups(
			addEventListener(element, 'focusin', onFocus, true),
			addEventListener(element, 'focusout', onFocus, true),
		);
	});

	const domReference = $derived(
		(root.floatingRootContext || EMPTY_ROOT_CONTEXT).useState('domReferenceElement'),
	);

	const positioning = useNavigationMenuAnchorPositioning(() => ({
		anchor: anchor ?? domReference,
		positionMethod,
		mounted: root.mounted,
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
		floatingRootContext: root.floatingRootContext,
		collisionAvoidance,
		shift: { rootBoundary: 'layoutViewport' },
		nodeId: getNodeId(),
		// Allows the menu to remain anchored without wobbling while its size
		// and position transition simultaneously when side=top or side=left.
		adaptiveOrigin,
	}));

	const positionerState: NavigationMenuPositionerState = $derived({
		open: root.open,
		side: positioning.side,
		align: positioning.align,
		anchorHidden: positioning.anchorHidden,
		instant,
	});

	$effect(() => {
		const open = root.open;
		const element = positionerElement;
		if (!open) {
			return undefined;
		}

		return untrack(() => {
			if (needsInitialInstantReset) {
				initialInstantTimeout.start(0, () => {
					needsInitialInstantReset = false;

					if (!resizeTimeout.isStarted()) {
						instant = false;
					}
				});
			}

			function handleResize() {
				flushSync(() => {
					instant = true;
				});

				resizeTimeout.start(100, () => {
					instant = false;
				});
			}

			const win = ownerWindow(element);
			return addEventListener(win, 'resize', handleResize);
		});
	});

	setNavigationMenuPositionerContext(positioning);
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={positionerState}
	bind:ref
	refs={[root.setPositionerElement]}
	stateAttributesMapping={popupStateMapping}
	props={mergeProps(
		...getPositionerProps({
			styles: positioning.positionerStyles,
			transitionStatus: root.transitionStatus,
			hidden: !root.mounted,
			inert: !root.open,
		}),
		elementProps,
	)}
	{children}
/>
