<!-- Ported from mui/base-ui packages/react/src/menu/positioner/MenuPositioner.tsx @ v1.9.0 -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { inertValue } from '../base/utils/inertValue.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import FloatingNode from '../base/react/floating-ui-react/components/FloatingNode.svelte';
	import { setMenuPositionerContext } from '../base/react/menu/positioner/MenuPositionerContext.svelte.js';
	import { useMenuRootContext } from '../base/react/menu/root/MenuRootContext.svelte.js';
	import type { MenuRoot } from '../base/react/menu/root/MenuRoot.js';
	import { useAnchorPositioning } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import InternalBackdrop from '../base/react/utils/InternalBackdrop.svelte';
	import { useMenuPortalContext } from '../base/react/menu/portal/MenuPortalContext.svelte.js';
	import {
		DROPDOWN_COLLISION_AVOIDANCE,
		POPUP_COLLISION_AVOIDANCE,
	} from '../base/react/internals/constants.js';
	import { useContextMenuRootContext } from '../base/react/context-menu/root/ContextMenuRootContext.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import type { MenuOpenEventDetails } from '../base/react/menu/utils/types.js';
	import { useTriggerSwitchTransition } from '../base/react/internals/useTriggerSwitchTransition.svelte.js';
	import { getPositionerProps } from '../base/react/utils/usePositioner.js';
	import { popupStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { useAnchoredPopupScrollLock } from '../base/react/utils/useAnchoredPopupScrollLock.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { MenuPositionerProps, MenuPositionerState } from './types.js';

	let {
		anchor: anchorProp,
		positionMethod: positionMethodProp = 'absolute',
		class: className,
		render,
		side,
		align: alignProp,
		sideOffset: sideOffsetRaw,
		alignOffset: alignOffsetRaw,
		collisionBoundary = 'clipping-ancestors',
		collisionPadding = 5,
		arrowPadding = 5,
		sticky = false,
		disableAnchorTracking = false,
		collisionAvoidance: collisionAvoidanceRaw,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: MenuPositionerProps = $props();

	const sideOffsetProp = $derived(sideOffsetRaw ?? 0);
	const alignOffsetProp = $derived(alignOffsetRaw ?? 0);
	const collisionAvoidanceProp = $derived(collisionAvoidanceRaw ?? DROPDOWN_COLLISION_AVOIDANCE);

	const rootContext = useMenuRootContext();
	const store = rootContext.store;
	const keepMounted = useMenuPortalContext();
	const contextMenuContext = useContextMenuRootContext(true);

	const parent = $derived(store.useState('parent'));
	const floatingRootContext = $derived(store.useState('floatingRootContext'));
	const floatingTreeRoot = $derived(store.useState('floatingTreeRoot'));
	const mounted = $derived(store.useState('mounted'));
	const open = $derived(store.useState('open'));
	const modal = $derived(store.useState('modal'));
	const openMethod = $derived(store.useState('openMethod'));
	const triggerElement = $derived(store.useState('activeTriggerElement'));
	const transitionStatus = $derived(store.useState('transitionStatus'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const instantType = $derived(store.useState('instantType'));
	const adaptiveOrigin = $derived(store.useState('adaptiveOrigin'));
	const lastOpenChangeReason = $derived(store.useState('lastOpenChangeReason'));
	const floatingNodeId = $derived(store.useState('floatingNodeId'));
	const floatingParentNodeId = $derived(store.useState('floatingParentNodeId'));
	const domReference = $derived(floatingRootContext.useState('domReferenceElement'));

	const resolved = $derived.by(() => {
		let anchor = anchorProp;
		let sideOffset = sideOffsetProp;
		let alignOffset = alignOffsetProp;
		let align = alignProp;
		let collisionAvoidance = collisionAvoidanceProp;
		if (parent.type === 'context-menu') {
			anchor = anchorProp ?? parent.context?.anchor;
			align = align ?? 'start';
			if (!side && align !== 'center') {
				alignOffset = alignOffsetRaw ?? 2;
				sideOffset = sideOffsetRaw ?? -5;
			}
		}

		let computedSide = side;
		let computedAlign = align;
		if (parent.type === 'menu') {
			computedSide = computedSide ?? 'inline-end';
			computedAlign = computedAlign ?? 'start';
			collisionAvoidance = collisionAvoidanceRaw ?? POPUP_COLLISION_AVOIDANCE;
		} else if (parent.type === 'menubar') {
			computedSide =
				computedSide ?? (parent.context.orientation === 'vertical' ? 'inline-end' : 'bottom');
			computedAlign = computedAlign ?? 'start';
		}

		return { anchor, sideOffset, alignOffset, computedSide, computedAlign, collisionAvoidance };
	});

	const contextMenu = $derived(parent.type === 'context-menu');

	const positioner = useAnchorPositioning(() => ({
		anchor: resolved.anchor,
		floatingRootContext,
		positionMethod: contextMenuContext ? 'fixed' : positionMethodProp,
		mounted,
		side: resolved.computedSide,
		sideOffset: resolved.sideOffset,
		align: resolved.computedAlign,
		alignOffset: resolved.alignOffset,
		arrowPadding: contextMenu ? 0 : arrowPadding,
		collisionBoundary,
		collisionPadding,
		sticky,
		nodeId: floatingNodeId,
		keepMounted: keepMounted(),
		disableAnchorTracking,
		collisionAvoidance: resolved.collisionAvoidance,
		shift: contextMenu
			? {
					crossAxis: !(
						'side' in resolved.collisionAvoidance && resolved.collisionAvoidance.side === 'flip'
					),
					rootBoundary: 'layoutViewport',
				}
			: undefined,
		externalTree: floatingTreeRoot,
		adaptiveOrigin,
		lazyFlip: rootContext.virtualFocus ? 'placement' : false,
	}));

	$effect(() => {
		const events = floatingTreeRoot.events;
		const nodeId = floatingNodeId;
		return untrack(() => {
			function onMenuOpenChange(details: MenuOpenEventDetails) {
				if (details.open) {
					if (details.parentNodeId === nodeId) {
						store.set('hoverEnabled', false);
					}
					if (
						details.nodeId !== nodeId &&
						details.parentNodeId === store.select('floatingParentNodeId')
					) {
						store.setOpen(false, createChangeEventDetails(REASONS.siblingOpen));
					}
				}
			}

			events.on('menuopenchange', onMenuOpenChange);

			return () => {
				events.off('menuopenchange', onMenuOpenChange);
			};
		});
	});

	$effect(() => {
		const events = floatingTreeRoot.events;
		return untrack(() => {
			if (store.select('floatingParentNodeId') == null) {
				return undefined;
			}

			function onParentClose(details: MenuOpenEventDetails) {
				if (details.open || details.nodeId !== store.select('floatingParentNodeId')) {
					return;
				}

				const reason: MenuRoot.ChangeEventReason = details.reason ?? REASONS.siblingOpen;
				store.setOpen(false, createChangeEventDetails(reason));
			}

			events.on('menuopenchange', onParentClose);

			return () => {
				events.off('menuopenchange', onParentClose);
			};
		});
	});

	const closeTimeout = useTimeout();

	// Clear pending close timeout when the menu closes.
	$effect(() => {
		if (!open) {
			untrack(() => closeTimeout.clear());
		}
	});

	// Close unrelated child submenus when hovering a different item in the parent menu.
	$effect(() => {
		const events = floatingTreeRoot.events;
		const isOpen = open;
		const trigger = triggerElement;
		return untrack(() => {
			function onItemHover(event: { nodeId: string | undefined; target: Element | null }) {
				// If an item within our parent menu is hovered, and this menu's trigger is not that item,
				// close this submenu. This ensures hovering a different item in the parent closes other branches.
				if (!isOpen || event.nodeId !== store.select('floatingParentNodeId')) {
					return;
				}

				if (event.target && trigger && trigger !== event.target) {
					const delay = store.select('closeDelay');
					if (delay > 0) {
						if (!closeTimeout.isStarted()) {
							closeTimeout.start(delay, () => {
								store.setOpen(false, createChangeEventDetails(REASONS.siblingOpen));
							});
						}
					} else {
						store.setOpen(false, createChangeEventDetails(REASONS.siblingOpen));
					}
				} else {
					// User re-hovered the submenu trigger, cancel pending close.
					closeTimeout.clear();
				}
			}

			events.on('itemhover', onItemHover);
			return () => {
				events.off('itemhover', onItemHover);
			};
		});
	});

	// PORT: React runs this child effect before the Root's effects, so a close is announced with
	// the node ids the menu had while open. Svelte runs the Root's effects first, and a popup that
	// unmounts at once clears the active trigger and swaps in the Root's own ids before this effect
	// sees `open` turn false, so the close reuses the ids of the last open announcement.
	let lastOpenNodeIds: { nodeId: string | undefined; parentNodeId: string | null } | null = null;

	$effect(() => {
		const isOpen = open;
		const nodeId = floatingNodeId;
		const parentNodeId = floatingParentNodeId;
		const ids = !isOpen && lastOpenNodeIds ? lastOpenNodeIds : { nodeId, parentNodeId };
		lastOpenNodeIds = isOpen ? { nodeId, parentNodeId } : null;
		const eventDetails: MenuOpenEventDetails = {
			open: isOpen,
			nodeId: ids.nodeId,
			parentNodeId: ids.parentNodeId,
			reason: untrack(() => store.select('lastOpenChangeReason')),
		};
		const events = floatingTreeRoot.events;

		untrack(() => events.emit('menuopenchange', eventDetails));
	});

	useTriggerSwitchTransition(() => ({
		store,
		domReference,
		positionerElement,
		open,
	}));

	const state: MenuPositionerState = $derived({
		open,
		side: positioner.side,
		align: positioner.align,
		anchorHidden: positioner.anchorHidden,
		nested: parent.type === 'menu',
		instant: instantType,
	});

	const menubarModal = $derived(parent.type === 'menubar' && parent.context.modal);
	const popupModal = $derived(modal && lastOpenChangeReason !== REASONS.triggerHover);

	useAnchoredPopupScrollLock(
		() => open && (menubarModal || popupModal),
		() => openMethod === 'touch',
		() => positionerElement,
		() => triggerElement,
	);

	const setPositionerElement = store.useStateSetter('positionerElement');

	const shouldRenderBackdrop = $derived(
		mounted &&
			parent.type !== 'menu' &&
			((parent.type !== 'menubar' && modal && lastOpenChangeReason !== REASONS.triggerHover) ||
				(parent.type === 'menubar' && parent.context.modal)),
	);

	// cuts a hole in the backdrop to allow pointer interaction with the menubar or dropdown menu trigger element
	const backdropCutout = $derived.by((): HTMLElement | null => {
		if (parent.type === 'menubar') {
			return parent.context.contentElement;
		}
		if (parent.type === undefined) {
			return triggerElement as HTMLElement | null;
		}
		return null;
	});

	const backdropRefs = $derived(
		parent.type === 'context-menu' || parent.type === 'nested-context-menu'
			? [parent.context.internalBackdropRef]
			: [],
	);

	setMenuPositionerContext(positioner);
</script>

{#if shouldRenderBackdrop}
	<InternalBackdrop refs={backdropRefs} inert={inertValue(!open)} cutout={backdropCutout} />
{/if}
<FloatingNode id={floatingNodeId}>
	<CompositeList
		elementsRef={store.context.itemDomElements}
		labelsRef={store.context.itemLabels}
		onMapChange={rootContext.syncHighlightedItem}
	>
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
					styles: positioner.positionerStyles,
					transitionStatus,
					hidden: !mounted,
					inert: !open,
				}),
				elementProps,
			)}
			{children}
		/>
	</CompositeList>
</FloatingNode>
