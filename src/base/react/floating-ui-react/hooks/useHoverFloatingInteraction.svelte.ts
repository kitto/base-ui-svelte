// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useHoverFloatingInteraction.ts @ v1.9.0
// Svelte: props come through a getter. Effects keep Base UI's dependency lists; stable callbacks
// are plain functions. Call during component init.
import { untrack } from 'svelte';
import { isElement } from '@floating-ui/utils/dom';
import { addEventListener } from '../../../utils/addEventListener.js';
import { mergeCleanups } from '../../../utils/mergeCleanups.js';
import { ownerDocument } from '../../../utils/owner.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { useTimeout } from '../../../utils/useTimeout.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import {
	useFloatingParentNodeId,
	useFloatingTreeGetter,
} from '../components/FloatingTree.svelte.js';
import type { FloatingRootContext } from '../types.js';
import { closest, contains, getTarget } from '../utils/element.js';
import { getNodeChildren } from '../utils/nodes.js';
import {
	applySafePolygonPointerEventsMutation,
	clearSafePolygonPointerEventsMutation,
	isInteractiveElement,
	useHoverInteractionSharedState,
} from './useHoverInteractionSharedState.js';
import {
	getDelay,
	isClickLikeOpenEvent as isClickLikeOpenEventShared,
	isHoverOpenEvent,
	isInsideEnabledTrigger,
} from './useHoverShared.js';

export type UseHoverFloatingInteractionProps = {
	/**
	 * Whether the Hook is enabled, including all internal Effects and event
	 * handlers.
	 * @default true
	 */
	enabled?: boolean | undefined;
	/**
	 * Waits for the specified time when the event listener runs before changing
	 * the `open` state.
	 * @default 0
	 */
	closeDelay?: number | (() => number) | undefined;
	/**
	 * Tree node id override for floating elements that participate in the tree
	 * without a `FloatingContext`, such as inline nested navigation menus.
	 */
	nodeId?: string | undefined;
};

/**
 * Provides hover interactions that should be attached to the floating element.
 */
export function useHoverFloatingInteraction(
	store: FloatingRootContext,
	getProps: () => UseHoverFloatingInteractionProps = () => ({}),
): void {
	const props = $derived(getProps());
	const enabled = $derived(props.enabled ?? true);
	const closeDelayProp = $derived(props.closeDelay ?? 0);
	const nodeIdProp = $derived(props.nodeId);

	const open = $derived(store.useState('open'));
	const floatingElement = $derived(store.useState('floatingElement'));
	const domReferenceElement = $derived(store.useState('domReferenceElement'));
	const { dataRef } = store.context;

	const getTree = useFloatingTreeGetter();
	// State, not a derived: cleanups and late callbacks still read the last tree after unmount,
	// as React closures do.
	let tree = $state.raw(untrack(getTree));
	$effect.pre(() => {
		tree = getTree();
	});
	const parentId = useFloatingParentNodeId();
	const instance = useHoverInteractionSharedState(store);

	const childClosedTimeout = useTimeout();

	function isClickLikeOpenEvent() {
		return isClickLikeOpenEventShared(dataRef.current.openEvent?.type, instance.interactedInside);
	}

	function isHoverOpen() {
		return isHoverOpenEvent(dataRef.current.openEvent?.type);
	}

	function clearPointerEvents() {
		clearSafePolygonPointerEventsMutation(instance);
	}

	useIsoLayoutEffect(
		() => {
			if (!open) {
				instance.pointerType = undefined;
				instance.restTimeoutPending = false;
				instance.interactedInside = false;
				clearPointerEvents();
			}
		},
		() => [open, instance],
	);

	$effect(() => clearPointerEvents);

	useIsoLayoutEffect(
		() => {
			if (!enabled) {
				return undefined;
			}

			if (
				open &&
				instance.handleCloseOptions?.blockPointerEvents &&
				isHoverOpen() &&
				isElement(domReferenceElement) &&
				floatingElement
			) {
				const ref = domReferenceElement as HTMLElement | SVGSVGElement;
				const floatingEl = floatingElement;
				const doc = ownerDocument(floatingElement);

				const parentFloating = tree?.nodesRef.current.find((node) => node.id === parentId)?.context
					?.elements.floating as HTMLElement | null;

				if (parentFloating) {
					parentFloating.style.pointerEvents = '';
				}

				// A keep-mounted submenu can appear in the tree before it opens, so a
				// cached scope or parent lookup may resolve to the submenu itself. That
				// would not shield sibling items in the parent menu.
				const cachedScopeElement =
					instance.pointerEventsScopeElement !== floatingEl
						? instance.pointerEventsScopeElement
						: null;
				const parentScopeElement = parentFloating !== floatingEl ? parentFloating : null;
				const scopeElement =
					instance.handleCloseOptions?.getScope?.() ??
					cachedScopeElement ??
					parentScopeElement ??
					(closest(ref, '[data-rootownerid]') as HTMLElement | SVGSVGElement | null) ??
					doc.body;

				applySafePolygonPointerEventsMutation(instance, {
					scopeElement,
					referenceElement: ref,
					floatingElement: floatingEl,
				});

				return () => {
					clearPointerEvents();
				};
			}

			return undefined;
		},
		() => [enabled, open, domReferenceElement, floatingElement, instance, tree, parentId],
	);

	$effect(() => {
		// Base UI's dependency list.
		const deps = [enabled, floatingElement, closeDelayProp, nodeIdProp] as const;
		const [isEnabled, floating, closeDelayValue, nodeIdValue] = deps;

		if (!isEnabled) {
			return undefined;
		}

		function hasParentChildren() {
			return !!(tree && parentId && getNodeChildren(tree.nodesRef.current, parentId).length > 0);
		}

		function closeWithDelay(event: MouseEvent) {
			const closeDelay = getDelay(closeDelayValue, 'close', instance.pointerType);
			const close = () => {
				store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
				tree?.events.emit('floating.closed', event);
			};

			if (closeDelay) {
				instance.openChangeTimeout.start(closeDelay, close);
			} else {
				instance.openChangeTimeout.clear();
				close();
			}
		}

		function handleInteractInside(event: PointerEvent) {
			const target = getTarget(event) as Element | null;
			if (!isInteractiveElement(target)) {
				instance.interactedInside = false;
				return;
			}

			instance.interactedInside = closest(target, '[aria-haspopup]') != null;
		}

		function onFloatingMouseEnter() {
			instance.openChangeTimeout.clear();
			childClosedTimeout.clear();
			tree?.events.off('floating.closed', onNodeClosed);
			clearPointerEvents();
		}

		function onFloatingMouseLeave(event: MouseEvent) {
			if (hasParentChildren() && tree) {
				tree.events.on('floating.closed', onNodeClosed);
				return;
			}

			if (isInsideEnabledTrigger(event.relatedTarget, store.context.triggerElements)) {
				// If the mouse is leaving the reference element to another trigger, don't explicitly close the popup
				// as it will be moved.
				return;
			}

			const currentNodeId = dataRef.current.floatingContext?.nodeId ?? nodeIdValue;
			const relatedTarget = event.relatedTarget;
			const isMovingIntoDescendantFloating =
				tree &&
				currentNodeId &&
				isElement(relatedTarget) &&
				getNodeChildren(tree.nodesRef.current, currentNodeId, false).some((node) =>
					contains(node.context?.elements.floating, relatedTarget as Element),
				);

			if (isMovingIntoDescendantFloating) {
				return;
			}

			// If the safePolygon handler is active, let it handle the close logic.
			if (instance.handler) {
				instance.handler(event);
				return;
			}

			clearPointerEvents();
			if (isHoverOpen() && !isClickLikeOpenEvent()) {
				closeWithDelay(event);
			}
		}

		function onNodeClosed(event: MouseEvent) {
			const currentTree = tree;
			if (!currentTree || !parentId || hasParentChildren()) {
				return;
			}
			// Allow the mouseenter event to fire in case child was closed because mouse moved into parent.
			childClosedTimeout.start(0, () => {
				currentTree.events.off('floating.closed', onNodeClosed);
				store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
				currentTree.events.emit('floating.closed', event);
			});
		}

		return mergeCleanups(
			floating && addEventListener(floating, 'mouseenter', onFloatingMouseEnter),
			floating && addEventListener(floating, 'mouseleave', onFloatingMouseLeave),
			floating && addEventListener(floating, 'pointerdown', handleInteractInside, true),
			() => {
				tree?.events.off('floating.closed', onNodeClosed);
			},
		);
	});
}
