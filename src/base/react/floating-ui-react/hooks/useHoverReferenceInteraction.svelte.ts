// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useHoverReferenceInteraction.ts @ v1.9.0
// Svelte: props come through a getter. The listener effect keeps Base UI's dependency list and
// reads the rest through mirrors. The returned props are a getter-backed object (`undefined`
// while disabled). `ReactDOM.flushSync` is Svelte's `flushSync`. Call during component init.
import { flushSync, untrack } from 'svelte';
import { isElement } from '@floating-ui/utils/dom';
import { addEventListener } from '../../../utils/addEventListener.js';
import { mergeCleanups } from '../../../utils/mergeCleanups.js';
import { ownerDocument } from '../../../utils/owner.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { useValueAsRef } from '../../../utils/useValueAsRef.svelte.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type { FloatingUIOpenChangeDetails, HTMLProps } from '../../internals/types.js';
import { useFloatingTreeGetter } from '../components/FloatingTree.svelte.js';
import type { FloatingTreeStore } from '../components/FloatingTreeStore.js';
import type { Delay, FloatingRootContext } from '../types.js';
import { contains, getTarget } from '../utils/element.js';
import { isMouseLikePointerType } from '../utils/event.js';
import {
	applySafePolygonPointerEventsMutation,
	clearSafePolygonPointerEventsMutation,
	resolveHoverInteractionSharedState,
	useHoverInteractionSharedState,
} from './useHoverInteractionSharedState.js';
import type { HandleClose, HandleCloseContextBase } from './useHoverShared.js';
import {
	getDelay,
	getRestMs,
	isClickLikeOpenEvent as isClickLikeOpenEventShared,
	isInsideEnabledTrigger,
} from './useHoverShared.js';

export interface UseHoverReferenceInteractionProps {
	enabled?: boolean | undefined;
	handleClose?: HandleClose | null | undefined;
	restMs?: number | (() => number) | undefined;
	delay?: Delay | (() => Delay) | undefined;
	move?: boolean | undefined;
	mouseOnly?: boolean | undefined;
	externalTree?: FloatingTreeStore | undefined;
	/**
	 * Whether the hook controls the active trigger. When false, the props are
	 * returned under the `trigger` key so they can be applied to inactive
	 * triggers via `getTriggerProps`.
	 * @default true
	 */
	isActiveTrigger?: boolean | undefined;
	triggerElementRef?: Readonly<{ current: Element | null }> | undefined;
	getHandleCloseContext?: (() => HandleCloseContextBase | null) | undefined;
	isClosing?: (() => boolean) | undefined;
	/**
	 * Called before each hover-driven open attempt (immediate, delayed, and rest-ms
	 * paths). Return `false` to veto; any other return value permits the open.
	 */
	shouldOpen?: (() => boolean) | undefined;
	/**
	 * Regression workaround (#5152): also cancels a pending hover-open from the
	 * trigger's `mouseout`, backing up a `mouseleave` that Chrome can drop during
	 * a fast pointer sweep and leave a submenu stuck open.
	 *
	 * WARNING: only enable on single-trigger, hover-driven roots (e.g.
	 * `Menu.SubmenuTrigger`). It skips the `isClickLikeOpenEvent()` and
	 * `isInsideEnabledTrigger()` checks `mouseleave` applies, so on a
	 * multi-trigger or click-driven root it cancels legitimate opens/closes.
	 * @default false
	 */
	guardStaleOpen?: boolean | undefined;
}

const EMPTY_REF: Readonly<{ current: Element | null }> = { current: null };

function resolveProps(props: UseHoverReferenceInteractionProps) {
	return {
		...props,
		enabled: props.enabled ?? true,
		delay: props.delay ?? 0,
		handleClose: props.handleClose ?? null,
		mouseOnly: props.mouseOnly ?? false,
		restMs: props.restMs ?? 0,
		move: props.move ?? true,
		triggerElementRef: props.triggerElementRef ?? EMPTY_REF,
		isActiveTrigger: props.isActiveTrigger ?? true,
		guardStaleOpen: props.guardStaleOpen ?? false,
	};
}

/**
 * Provides hover interactions that should be attached to reference or trigger
 * elements. Svelte port: returns a getter for the props.
 */
export function useHoverReferenceInteraction(
	storeOrGetter: FloatingRootContext | (() => FloatingRootContext),
	getProps: () => UseHoverReferenceInteractionProps = () => ({}),
): () => HTMLProps | undefined {
	const props = $derived(resolveProps(getProps()));

	// Svelte port: a getter lets a trigger follow a handle's store when a Root attaches its own,
	// as React re-renders the trigger with the new `floatingRootContext`.
	const getStore = typeof storeOrGetter === 'function' ? storeOrGetter : () => storeOrGetter;
	const store = $derived(getStore());
	const dataRef = $derived(store.context.dataRef);
	const events = $derived(store.context.events);

	const getTree = useFloatingTreeGetter(() => props.externalTree);
	// State, not a derived: cleanups and late callbacks still read the last tree after unmount,
	// as React closures do.
	let tree = $state.raw(untrack(getTree));
	$effect.pre(() => {
		tree = getTree();
	});

	const ownInstance = useHoverInteractionSharedState(untrack(getStore));
	const instance = $derived(resolveHoverInteractionSharedState(store, ownInstance));
	const isHoverCloseActiveRef = { current: false };

	const handleCloseRef = useValueAsRef(() => props.handleClose);
	const delayRef = useValueAsRef(() => props.delay);
	const restMsRef = useValueAsRef(() => props.restMs);
	const enabledRef = useValueAsRef(() => props.enabled);
	const shouldOpenRef = useValueAsRef(() => props.shouldOpen);
	const isClosingRef = useValueAsRef(() => props.isClosing);
	const mouseOnlyRef = useValueAsRef(() => props.mouseOnly);

	function isClickLikeOpenEvent() {
		return isClickLikeOpenEventShared(dataRef.current.openEvent?.type, instance.interactedInside);
	}

	function checkShouldOpen() {
		return shouldOpenRef.current?.() !== false;
	}

	function isOverInactiveTrigger(
		currentDomReference: Element | null,
		currentTarget: Element,
		target: EventTarget | null,
	): boolean {
		const allTriggers = store.context.triggerElements;

		// Fast path for normal usage where handlers are attached directly to triggers.
		if (allTriggers.hasElement(currentTarget)) {
			return !currentDomReference || !contains(currentDomReference, currentTarget);
		}

		// Fallback for delegated/wrapper usage where currentTarget may be outside the trigger map.
		if (!isElement(target)) {
			return false;
		}

		const targetElement = target as Element;
		return (
			allTriggers.hasMatchingElement((trigger) => contains(trigger, targetElement)) &&
			(!currentDomReference || !contains(currentDomReference, targetElement))
		);
	}

	function cleanupMouseMoveHandler() {
		if (!instance.handler) {
			return;
		}

		const doc = ownerDocument(store.select('domReferenceElement'));
		doc.removeEventListener('mousemove', instance.handler);
		instance.handler = undefined;
	}

	function clearPointerEvents() {
		clearSafePolygonPointerEventsMutation(instance);
	}

	// Base UI assigns this during render.
	$effect.pre(() => {
		if (props.isActiveTrigger) {
			instance.handleCloseOptions = props.handleClose?.__options;
		}
	});

	useIsoLayoutEffect(
		() => cleanupMouseMoveHandler,
		() => [],
	);

	// When closing before opening, clear the delay timeouts to cancel it
	// from showing.
	useIsoLayoutEffect(
		() => {
			if (!props.enabled) {
				return undefined;
			}

			function onOpenChangeLocal(details: FloatingUIOpenChangeDetails) {
				if (!details.open) {
					isHoverCloseActiveRef.current = details.reason === REASONS.triggerHover;
					cleanupMouseMoveHandler();
					instance.openChangeTimeout.clear();
					instance.restTimeout.clear();
					instance.blockMouseMove = true;
					instance.restTimeoutPending = false;
				} else {
					isHoverCloseActiveRef.current = false;
				}
			}

			events.on('openchange', onOpenChangeLocal);
			return () => {
				events.off('openchange', onOpenChangeLocal);
			};
		},
		() => [props.enabled, events, instance],
	);

	useIsoLayoutEffect(
		() => {
			const {
				enabled,
				isActiveTrigger,
				mouseOnly,
				move,
				triggerElementRef,
				getHandleCloseContext,
				guardStaleOpen,
			} = props;
			if (!enabled) {
				return undefined;
			}

			function closeWithDelay(event: MouseEvent, runElseBranch = true) {
				const closeDelay = getDelay(delayRef.current, 'close', instance.pointerType);
				if (closeDelay) {
					instance.openChangeTimeout.start(closeDelay, () => {
						store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
						tree?.events.emit('floating.closed', event);
					});
				} else if (runElseBranch) {
					instance.openChangeTimeout.clear();
					store.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
					tree?.events.emit('floating.closed', event);
				}
			}

			const trigger =
				(triggerElementRef.current as HTMLElement | null) ??
				(isActiveTrigger ? (store.select('domReferenceElement') as HTMLElement | null) : null);

			if (!isElement(trigger)) {
				return undefined;
			}

			function onMouseEnter(event: MouseEvent) {
				instance.openChangeTimeout.clear();
				instance.blockMouseMove = false;

				if (mouseOnly && !isMouseLikePointerType(instance.pointerType)) {
					return;
				}

				// Only rest delay is set; there's no fallback delay.
				// This will be handled by `onMouseMove`.
				const restMsValue = getRestMs(restMsRef.current);
				const openDelay = getDelay(delayRef.current, 'open', instance.pointerType);
				const eventTarget = getTarget(event);
				const currentTarget = (event.currentTarget as HTMLElement) ?? null;
				const currentDomReference = store.select('domReferenceElement');
				let triggerNode = currentTarget;

				// Wrapper/delegated mode: resolve the actual trigger from the event target.
				if (isElement(eventTarget) && !store.context.triggerElements.hasElement(eventTarget)) {
					for (const triggerElement of store.context.triggerElements.elements()) {
						if (contains(triggerElement, eventTarget)) {
							triggerNode = triggerElement as HTMLElement;
							break;
						}
					}
				}

				// Wrapper/delegated mode fallback: if the wrapper contains the active trigger,
				// treat this as re-entering that active trigger.
				if (
					isElement(currentTarget) &&
					isElement(currentDomReference) &&
					!store.context.triggerElements.hasElement(currentTarget) &&
					contains(currentTarget, currentDomReference)
				) {
					triggerNode = currentDomReference as HTMLElement;
				}

				const isOverInactive =
					triggerNode == null
						? false
						: isOverInactiveTrigger(currentDomReference, triggerNode, eventTarget);
				const isOpen = store.select('open');
				const isInClosingTransition =
					isClosingRef.current?.() ?? store.select('transitionStatus') === 'ending';
				const isHoverCloseTransition =
					!isOpen && isInClosingTransition && isHoverCloseActiveRef.current;
				const isReenteringSameTriggerDuringCloseTransition =
					!isOverInactive &&
					isElement(triggerNode) &&
					isElement(currentDomReference) &&
					contains(currentDomReference, triggerNode) &&
					isHoverCloseTransition;
				const isRestOnlyDelay = restMsValue > 0 && !openDelay;
				const shouldOpenImmediately =
					(isOverInactive && (isOpen || isHoverCloseTransition)) ||
					isReenteringSameTriggerDuringCloseTransition;

				const shouldOpen = !isOpen || isOverInactive;

				// Open immediately when moving between triggers while open, or during
				// a hover-driven close transition (including same-trigger re-entry).
				if (shouldOpenImmediately) {
					if (checkShouldOpen()) {
						store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, triggerNode));
					}
					return;
				}

				if (isRestOnlyDelay) {
					return;
				}

				if (openDelay) {
					instance.openChangeTimeout.start(openDelay, () => {
						if (shouldOpen && checkShouldOpen()) {
							store.setOpen(
								true,
								createChangeEventDetails(REASONS.triggerHover, event, triggerNode),
							);
						}
					});
				} else if (shouldOpen) {
					if (checkShouldOpen()) {
						store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, triggerNode));
					}
				}
			}

			function onMouseLeave(event: MouseEvent) {
				if (isClickLikeOpenEvent()) {
					clearPointerEvents();
					return;
				}

				cleanupMouseMoveHandler();

				const domReferenceElement = store.select('domReferenceElement');
				const doc = ownerDocument(domReferenceElement);
				instance.restTimeout.clear();
				instance.restTimeoutPending = false;

				const handleCloseContextBase = dataRef.current.floatingContext ?? getHandleCloseContext?.();

				if (isInsideEnabledTrigger(event.relatedTarget, store.context.triggerElements)) {
					return;
				}

				if (handleCloseRef.current && handleCloseContextBase) {
					if (!store.select('open')) {
						instance.openChangeTimeout.clear();
					}

					const currentTrigger = triggerElementRef.current;

					instance.handler = handleCloseRef.current({
						...handleCloseContextBase,
						tree,
						x: event.clientX,
						y: event.clientY,
						onClose() {
							clearPointerEvents();
							cleanupMouseMoveHandler();
							if (
								enabledRef.current &&
								!isClickLikeOpenEvent() &&
								currentTrigger === store.select('domReferenceElement')
							) {
								closeWithDelay(event, true);
							}
						},
					});

					doc.addEventListener('mousemove', instance.handler);
					instance.handler(event);

					return;
				}

				const shouldClose =
					instance.pointerType === 'touch'
						? !contains(store.select('floatingElement'), event.relatedTarget as Element | null)
						: true;

				if (shouldClose) {
					closeWithDelay(event);
				}
			}

			// Backup cancellation for Chrome's dropped `mouseleave` — see `guardStaleOpen`.
			function onMouseOut(event: MouseEvent) {
				if (contains(trigger, event.relatedTarget as Element | null)) {
					return; // moved within the trigger's own subtree
				}
				instance.openChangeTimeout.clear();
				instance.restTimeout.clear();
				instance.restTimeoutPending = false;
			}

			const staleOpenGuard = guardStaleOpen
				? addEventListener(trigger, 'mouseout', onMouseOut)
				: undefined;

			if (move) {
				return mergeCleanups(
					addEventListener(trigger, 'mousemove', onMouseEnter, { once: true }),
					addEventListener(trigger, 'mouseenter', onMouseEnter),
					addEventListener(trigger, 'mouseleave', onMouseLeave),
					staleOpenGuard,
				);
			}

			return mergeCleanups(
				addEventListener(trigger, 'mouseenter', onMouseEnter),
				addEventListener(trigger, 'mouseleave', onMouseLeave),
				staleOpenGuard,
			);
		},
		() => [
			dataRef,
			store,
			props.enabled,
			instance,
			props.isActiveTrigger,
			props.mouseOnly,
			props.move,
			props.triggerElementRef,
			tree,
			props.getHandleCloseContext,
			props.guardStaleOpen,
		],
	);

	function setPointerRef(event: PointerEvent) {
		instance.pointerType = event.pointerType;
	}

	const referenceProps: HTMLProps = {
		onpointerdown: setPointerRef,
		onpointerenter: setPointerRef,
		onmousemove(event: MouseEvent) {
			const trigger = event.currentTarget as HTMLElement;

			const currentDomReference = store.select('domReferenceElement');
			const currentOpen = store.select('open');
			const isOverInactive = isOverInactiveTrigger(currentDomReference, trigger, event.target);

			if (mouseOnlyRef.current && !isMouseLikePointerType(instance.pointerType)) {
				return;
			}

			if (currentOpen && isOverInactive && instance.handleCloseOptions?.blockPointerEvents) {
				const floatingElement = store.select('floatingElement');

				if (floatingElement) {
					const scopeElement =
						instance.handleCloseOptions?.getScope?.() ?? trigger.ownerDocument.body;

					applySafePolygonPointerEventsMutation(instance, {
						scopeElement,
						referenceElement: trigger,
						floatingElement,
					});
				}
			}

			const restMsValue = getRestMs(restMsRef.current);
			if ((currentOpen && !isOverInactive) || restMsValue === 0) {
				return;
			}

			if (
				!isOverInactive &&
				instance.restTimeoutPending &&
				event.movementX ** 2 + event.movementY ** 2 < 2
			) {
				return;
			}

			instance.restTimeout.clear();

			function handleMouseMove() {
				instance.restTimeoutPending = false;

				// A delayed hover open should not override a click-like open that happened
				// while the hover delay was pending.
				if (isClickLikeOpenEvent()) {
					return;
				}

				const latestOpen = store.select('open');

				if (!instance.blockMouseMove && (!latestOpen || isOverInactive) && checkShouldOpen()) {
					store.setOpen(true, createChangeEventDetails(REASONS.triggerHover, event, trigger));
				}
			}

			if (instance.pointerType === 'touch') {
				flushSync(() => {
					handleMouseMove();
				});
			} else if (isOverInactive && currentOpen) {
				handleMouseMove();
			} else {
				instance.restTimeoutPending = true;
				instance.restTimeout.start(restMsValue, handleMouseMove);
			}
		},
	};

	return () => (props.enabled ? referenceProps : undefined);
}
