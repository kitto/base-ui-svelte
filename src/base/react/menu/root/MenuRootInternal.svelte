<!--
	Svelte port of MenuRootInternal in packages/react/src/menu/root/MenuRoot.tsx @ v1.9.0
	Props arrive as one object so controlled props stay reactive. `useStableCallback` handlers are
	plain functions reading the latest values; `useMemo` values are `$derived`.
-->
<script lang="ts" generics="Payload">
	import { untrack } from 'svelte';
	import { useTimeout } from '../../../utils/useTimeout.js';
	import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
	import { EMPTY_ARRAY, EMPTY_OBJECT } from '../../../utils/empty.js';
	import FloatingTree from '../../floating-ui-react/components/FloatingTree.component.svelte';
	import {
		useFloatingNodeId,
		useFloatingParentNodeId,
	} from '../../floating-ui-react/components/FloatingTree.svelte.js';
	import { useDismiss } from '../../floating-ui-react/hooks/useDismiss.svelte.js';
	import { useListNavigation } from '../../floating-ui-react/hooks/useListNavigation.svelte.js';
	import { useTypeahead } from '../../floating-ui-react/hooks/useTypeahead.svelte.js';
	import { useSyncedFloatingRootContext } from '../../floating-ui-react/hooks/useSyncedFloatingRootContext.svelte.js';
	import { provideReactTreeScope } from '../../floating-ui-react/utils/reactTreeScope.js';
	import { setMenuRootContext, useMenuRootContext } from './MenuRootContext.svelte.js';
	import type { MenuRootContext } from './MenuRootContext.svelte.js';
	import { useMenubarContext } from '../../menubar/MenubarContext.svelte.js';
	import { TYPEAHEAD_RESET_MS } from '../../internals/constants.js';
	import { useDirection } from '../../internals/direction-context/DirectionContext.svelte.js';
	import { useOpenInteractionType } from '../../utils/useOpenInteractionType.svelte.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../../internals/createBaseUIEventDetails.js';
	import { REASONS } from '../../internals/reasons.js';
	import { getHighlightReason } from '../../utils/getHighlightReason.js';
	import { useContextMenuRootContext } from '../../context-menu/root/ContextMenuRootContext.svelte.js';
	import type { ContextMenuRootContext } from '../../context-menu/root/ContextMenuRootContext.svelte.js';
	import { mergeProps } from '../../../../internal/merge-props.js';
	import { useAnimationsFinished } from '../../internals/useAnimationsFinished.js';
	import { MenuStore } from '../store/MenuStore.js';
	import type { State as MenuStoreState } from '../store/MenuStore.js';
	import {
		attachPreventUnmountOnClose,
		FOCUSABLE_POPUP_PROPS,
		createPopupOpenState,
		useImplicitActiveTrigger,
		useOpenStateTransitions,
		usePopupInteractionProps,
	} from '../../utils/popups/popupStoreUtils.svelte.js';
	import PopupHandleAttachment from '../../utils/popups/PopupHandleAttachment.svelte';
	import { useBaseUiId } from '../../internals/useBaseUiId.js';
	import { isKeyboardClick, isKeyboardOpen } from '../utils/isKeyboardOpen.js';
	import type { MenuParent, MenuRoot, MenuRootInternalProps } from './MenuRoot.js';

	let { props }: { props: MenuRootInternalProps<Payload> } = $props();

	const defaultOpen = $derived(props.defaultOpen ?? false);
	const disabledProp = $derived(props.disabled ?? false);
	const modalProp = $derived(props.modal);
	const loopFocus = $derived(props.loopFocus ?? true);
	const orientation = $derived(props.orientation ?? 'vertical');
	const closeParentOnEsc = $derived(props.closeParentOnEsc ?? false);
	const highlightItemOnHover = $derived(props.highlightItemOnHover ?? true);
	const isSubmenu = $derived(props.isSubmenu ?? false);
	const virtualFocus = $derived(props.virtualFocus ?? false);
	const allowEscape = $derived(props.allowEscape ?? true);
	const resetOnPointerLeave = $derived(props.resetOnPointerLeave ?? true);

	const contextMenuContext = useContextMenuRootContext(true);
	const parentMenuRootContext = useMenuRootContext(true);
	const menubarContext = useMenubarContext(true);

	// Depend on the stable pieces rather than the parent context object, so a parent context
	// invalidation doesn't cascade into every descendant root's context.
	const enclosingMenuStore = parentMenuRootContext?.store;
	const parentVirtualFocus = $derived(parentMenuRootContext?.virtualFocus ?? false);

	const parentFromContext: MenuParent = $derived.by(() => {
		if (isSubmenu && enclosingMenuStore) {
			return {
				type: 'menu',
				store: enclosingMenuStore,
			};
		}

		if (menubarContext) {
			return {
				type: 'menubar',
				context: menubarContext,
			};
		}

		// Ensure this is not a Menu nested inside ContextMenu.Trigger.
		// ContextMenu parentContext is always undefined as ContextMenu.Root is instantiated with
		// a MenuRootContext of `undefined`.
		if (contextMenuContext && !enclosingMenuStore) {
			return {
				type: 'context-menu',
				context: contextMenuContext,
			};
		}

		return {
			type: undefined,
		};
	});

	const uid = $props.id();
	const rootId = useBaseUiId(undefined, `${uid}-root`);
	const defaultFloatingId = useBaseUiId(undefined, uid);

	let renderedFloatingId = $state<string | undefined>(undefined);

	// A registered `''` means the popup rendered with an explicitly empty id, so nothing may point
	// at the generated fallback.
	const floatingId = $derived((renderedFloatingId ?? defaultFloatingId) || undefined);

	const floatingParentNodeIdFromContext = useFloatingParentNodeId();

	// Svelte: stands in for React's event bubbling through portals (see reactTreeScope.ts).
	provideReactTreeScope();

	const initialParent = untrack(() => parentFromContext);
	const parentMenuStore = initialParent.type === 'menu' ? initialParent.store : undefined;
	// An initially open submenu should animate in only when the user watches it appear, i.e. when
	// its subtree mounts because the parent popup is playing its own enter transition. A parent
	// that was `defaultOpen` at page load never passes through `'starting'`, and under a
	// `keepMounted` parent these initializers run at page load while the parent's status is still
	// `undefined` — in both cases the submenu is page-load content that must not animate. Gated on
	// being open at mount so a closed submenu doesn't seed `instantType` it would never clear.
	const animateInitialOpen = untrack(
		() => (props.open ?? defaultOpen) && parentMenuStore?.state.transitionStatus === 'starting',
	);

	// Mirror an instantly-opened parent (e.g. keyboard click) so `[data-instant]` styling
	// suppresses the enter transition on both popups or neither.
	const seededInstantType = animateInitialOpen ? parentMenuStore?.state.instantType : undefined;

	const store = untrack(() => {
		const menuStore = new MenuStore<Payload>(
			{
				open: defaultOpen,
				openProp: props.open,
				activeTriggerId: props.defaultTriggerId ?? null,
				triggerIdProp: props.triggerId,
				parent: initialParent,
				disabled: disabledProp,
				highlightItemOnHover,
				modal: initialParent.type === undefined ? modalProp : undefined,
				rootId,
				instantType: seededInstantType,
			},
			floatingId,
			floatingParentNodeIdFromContext != null,
		);
		// A stable ref object, so descendants can read it during render from the first commit.
		menuStore.context.virtualFocusRef = props.virtualFocusRef;
		return menuStore;
	});

	store.useControlledProp('openProp', () => props.open);
	store.useControlledProp('triggerIdProp', () => props.triggerId);

	store.useContextCallback('onOpenChangeComplete', () => props.onOpenChangeComplete);

	// A detached trigger hands the store its own tree when it opens the menu.
	const floatingTreeRoot = $derived(store.useState('floatingTreeRoot'));

	const floatingNodeIdFromContext = useFloatingNodeId(() => floatingTreeRoot, `${uid}-node`);

	const open = $derived(store.useState('open'));
	const activeTriggerElement = $derived(store.useState('activeTriggerElement'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const hoverEnabled = $derived(store.useState('hoverEnabled'));
	const disabled = $derived(store.useState('disabled'));
	const lastOpenChangeReason = $derived(store.useState('lastOpenChangeReason'));
	const parent = $derived(store.useState('parent'));
	const activeIndex = $derived(store.useState('activeIndex'));
	const keyboardOpen = $derived(store.useState('keyboardOpen'));
	const payload = $derived(store.useState('payload') as Payload | undefined);
	const floatingParentNodeId = $derived(store.useState('floatingParentNodeId'));

	const openEventRef: { current: Event | null } = { current: null };
	const allowOutsidePressDismissalRef = {
		current: untrack(() => parent.type) !== 'context-menu',
	};
	const allowOutsidePressDismissalTimeout = useTimeout();
	const allowTouchToCloseRef = { current: true };
	const allowTouchToCloseTimeout = useTimeout();

	const nested = $derived(floatingParentNodeId != null);

	if (process.env.NODE_ENV !== 'production') {
		$effect.pre(() => {
			if (parent.type !== undefined && modalProp !== undefined) {
				console.warn(
					'Base UI: The `modal` prop is not supported on nested menus. It will be ignored.',
				);
			}
		});
	}

	const interactionType = useOpenInteractionType(() => open);

	store.useSyncedValues(() => ({
		disabled: disabledProp,
		highlightItemOnHover,
		modal: parent.type === undefined ? modalProp : undefined,
		openMethod: interactionType.openMethod,
		rootId,
	}));

	useImplicitActiveTrigger(store);
	const transitions = useOpenStateTransitions(
		() => open,
		store,
		() => {
			store.set('allowMouseEnter', false);
		},
		animateInitialOpen,
	);
	const { forceUnmount } = transitions;
	const transitionStatus = $derived(transitions.transitionStatus);

	const runOnceAnimationsFinish = useAnimationsFinished(store.context.popupRef);

	// An inherited `instantType` is only for the initial reveal. A later controlled `open` flip
	// bypasses `setOpen`, so nothing would reset it and `[data-instant]` would wrongly suppress
	// every subsequent transition. Clear it once the enter phase settles, unless an interactive
	// open change already replaced it.
	$effect(() => {
		const isOpen = open;
		const status = transitionStatus;
		return untrack(() => {
			if (seededInstantType === undefined) {
				return undefined;
			}

			const clearSeededInstantType = () => {
				if (store.state.instantType === seededInstantType) {
					store.set('instantType', undefined);
				}
			};

			// A controlled close can interrupt the initial enter before the animations-finished cleanup
			// below fires. Nothing is left to protect once closing starts, so clear now or the next
			// reopen renders a stale `[data-instant]`.
			if (!isOpen) {
				clearSeededInstantType();
				return undefined;
			}

			if (status !== undefined) {
				return undefined;
			}

			// With no popup element there is no enter transition to protect, and
			// `useAnimationsFinished` would return without invoking the callback. Clear immediately.
			if (store.context.popupRef.current == null) {
				clearSeededInstantType();
				return undefined;
			}

			const abortController = new AbortController();
			runOnceAnimationsFinish(clearSeededInstantType, abortController.signal);

			return () => {
				abortController.abort();
			};
		});
	});

	useIsoLayoutEffect(
		() => {
			if (contextMenuContext && !parentMenuRootContext) {
				// This is a context menu root.
				// It doesn't support detached triggers yet, so we have to sync the parent context manually.
				store.update({
					parent: {
						type: 'context-menu',
						context: contextMenuContext,
					},
					floatingNodeId: floatingNodeIdFromContext,
					floatingParentNodeId: floatingParentNodeIdFromContext,
				});
			} else if (parentMenuRootContext || !store.select('activeTriggerElement')) {
				// Without an active trigger, the root must supply its own tree IDs.
				// Read the store here: a trigger can register after render, before this effect.
				store.update({
					floatingNodeId: floatingNodeIdFromContext,
					floatingParentNodeId: floatingParentNodeIdFromContext,
				});
			}
		},
		() => [activeTriggerElement],
	);

	$effect(() => {
		const isOpen = open;
		const parentType = parent.type;
		untrack(() => {
			if (!isOpen) {
				openEventRef.current = null;
			}

			if (parentType !== 'context-menu') {
				return;
			}

			if (!isOpen) {
				allowOutsidePressDismissalTimeout.clear();
				allowOutsidePressDismissalRef.current = false;
				return;
			}

			// With `mousedown` outside press events and long press touch input, there
			// needs to be a grace period after opening to ensure the dismissal event
			// doesn't fire immediately after open.
			allowOutsidePressDismissalTimeout.start(500, () => {
				allowOutsidePressDismissalRef.current = true;
			});
		});
	});

	useIsoLayoutEffect(
		() => {
			if (!open && !hoverEnabled) {
				store.set('hoverEnabled', true);
			}
		},
		() => [open, hoverEnabled],
	);

	function setOpen(
		nextOpen: boolean,
		eventDetails: Omit<MenuRoot.ChangeEventDetails, 'preventUnmountOnClose'>,
	) {
		const reason = eventDetails.reason;

		// Read the store directly, as relayed tree events and stale hover timers can request
		// a close after the state changed but before this component re-rendered.
		if (!nextOpen && !store.select('open')) {
			return;
		}

		const currentActiveTriggerElement = untrack(() => activeTriggerElement);
		if (
			untrack(() => open) === nextOpen &&
			eventDetails.trigger === currentActiveTriggerElement &&
			untrack(() => lastOpenChangeReason) === reason
		) {
			return;
		}

		const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(
			eventDetails as MenuRoot.ChangeEventDetails,
		);

		// Do not immediately reset the activeTriggerId to allow
		// exit animations to play and focus to be returned correctly.
		if (!nextOpen && eventDetails.trigger == null) {
			eventDetails.trigger = currentActiveTriggerElement ?? undefined;
		}

		props.onOpenChange?.(nextOpen, eventDetails as MenuRoot.ChangeEventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		store.state.floatingRootContext.dispatchOpenChange(nextOpen, eventDetails);

		const nativeEvent = eventDetails.event as Event;
		if (
			nextOpen === false &&
			reason !== REASONS.itemPress &&
			nativeEvent?.type === 'click' &&
			(nativeEvent as PointerEvent).pointerType === 'touch' &&
			!allowTouchToCloseRef.current
		) {
			return;
		}

		// Prevent the menu from closing on mobile devices that have a delayed click event.
		// In some cases the menu, when tapped, will fire the focus event first and then the click event.
		// Without this guard, the menu will close immediately after opening.
		if (nextOpen && reason === REASONS.triggerFocus) {
			allowTouchToCloseRef.current = false;
			allowTouchToCloseTimeout.start(300, () => {
				allowTouchToCloseRef.current = true;
			});
		} else {
			allowTouchToCloseRef.current = true;
			allowTouchToCloseTimeout.clear();
		}

		const isDismissClose = !nextOpen && (reason === REASONS.escapeKey || reason == null);

		openEventRef.current = eventDetails.event;

		const popupOpenState = createPopupOpenState(
			store.state,
			nextOpen,
			eventDetails.trigger,
			shouldPreventUnmountOnClose(),
		) as ReturnType<typeof createPopupOpenState> & {
			openChangeReason: MenuRoot.ChangeEventReason;
			instantType: MenuStoreState<Payload>['instantType'];
			keyboardOpen: boolean;
		};

		popupOpenState.openChangeReason = reason;
		popupOpenState.keyboardOpen = nextOpen && isKeyboardOpen(reason, nativeEvent);

		const parentType = untrack(() => parent.type);
		if (
			parentType === 'menubar' &&
			(reason === REASONS.triggerFocus ||
				reason === REASONS.focusOut ||
				reason === REASONS.triggerHover ||
				reason === REASONS.listNavigation ||
				reason === REASONS.siblingOpen)
		) {
			popupOpenState.instantType = 'group';
		} else if (isKeyboardClick(reason, nativeEvent)) {
			popupOpenState.instantType = 'click';
		} else if (isDismissClose) {
			popupOpenState.instantType = 'dismiss';
		} else {
			popupOpenState.instantType = undefined;
		}

		// `instantType` must land in the same update that mounts the popup subtree.
		store.update(popupOpenState);
	}

	const floatingRootContext = useSyncedFloatingRootContext(() => ({
		popupStore: store,
		floatingRootContext: store.state.floatingRootContext,
		floatingId,
		nested: floatingParentNodeIdFromContext != null,
		onOpenChange: setOpen,
	}));

	const floatingEvents = floatingRootContext.context.events;

	// Registered in a layout effect (not a passive one) so `setOpen` emits from imperative
	// `MenuHandle.open()` calls made in the same commit this root mounts are received instead of
	// being silently dropped.
	useIsoLayoutEffect(
		() => {
			const handleSetOpenEvent = ({
				open: nextOpen,
				eventDetails,
			}: {
				open: boolean;
				eventDetails: MenuRoot.ChangeEventDetails;
			}) => setOpen(nextOpen, eventDetails);

			floatingEvents.on('setOpen', handleSetOpenEvent);

			return () => {
				floatingEvents?.off('setOpen', handleSetOpenEvent);
			};
		},
		() => [],
	);

	useIsoLayoutEffect(
		() => store.subscribeToParentMenu(),
		() => [],
	);

	function handleImperativeClose() {
		store.setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
	}

	// `useImperativeHandle(actionsRef, …)`
	useIsoLayoutEffect(
		() => {
			const actionsRef = props.actionsRef;
			if (!actionsRef) {
				return undefined;
			}
			actionsRef.current = { unmount: forceUnmount, close: handleImperativeClose };
			// Svelte: a keyed replacement can mount before an outgoing Root with an outro is destroyed,
			// so clear the ref only while it still holds this Root's actions.
			const actions = actionsRef.current;
			return () => {
				if (actionsRef.current === actions) {
					actionsRef.current = null;
				}
			};
		},
		() => [props.actionsRef],
	);

	const ctx: ContextMenuRootContext | undefined = $derived(
		parent.type === 'context-menu' ? parent.context : undefined,
	);

	// `useImperativeHandle(ctx?.positionerRef, () => positionerElement)`
	useIsoLayoutEffect(
		() => {
			const positionerRef = ctx?.positionerRef;
			if (!positionerRef) {
				return undefined;
			}
			positionerRef.current = positionerElement;
			return () => {
				positionerRef.current = null;
			};
		},
		() => [ctx?.positionerRef, positionerElement],
	);

	// `useImperativeHandle(ctx?.actionsRef, () => ({ setOpen }))`
	useIsoLayoutEffect(
		() => {
			const actionsRef = ctx?.actionsRef;
			if (!actionsRef) {
				return undefined;
			}
			actionsRef.current = { setOpen };
			// Svelte: a keyed replacement can mount before an outgoing Root with an outro is destroyed,
			// so clear the ref only while it still holds this Root's actions.
			const actions = actionsRef.current;
			return () => {
				if (actionsRef.current === actions) {
					actionsRef.current = null;
				}
			};
		},
		() => [ctx?.actionsRef],
	);

	const dismiss = useDismiss(floatingRootContext, () => ({
		enabled: !disabled,
		bubbles: { escapeKey: closeParentOnEsc && parent.type === 'menu' },
		outsidePress() {
			if (parent.type !== 'context-menu' || openEventRef.current?.type === 'contextmenu') {
				return true;
			}

			return allowOutsidePressDismissalRef.current;
		},
		externalTree: nested ? floatingTreeRoot : undefined,
	}));

	const direction = useDirection();

	const listNavigation = useListNavigation(floatingRootContext, () => ({
		enabled: !disabled,
		listRef: store.context.itemDomElements,
		activeIndex,
		virtual: virtualFocus,
		nested: parent.type === 'menubar' || (!virtualFocus && parent.type !== undefined),
		parentOrientation: parent.type === 'menubar' ? parent.context.orientation : undefined,
		loopFocus,
		// Filtered menus keep DOM focus on the input, while keyboard and virtual opens initially
		// highlight an item as ordinary menus do. The input stays in the arrow-key loop unless the
		// filter highlights automatically.
		focusItemOnOpen: virtualFocus ? keyboardOpen : undefined,
		allowEscape: virtualFocus && loopFocus && allowEscape,
		orientation,
		// A virtual-focus list can navigate on either axis, but its trigger always opens on the
		// vertical one.
		triggerOrientation: virtualFocus ? 'vertical' : orientation,
		rtl: direction() === 'rtl',
		disabledIndices: EMPTY_ARRAY,
		onNavigate(nextActiveIndex, event) {
			store.setActiveIndex(nextActiveIndex, getHighlightReason(event), event);
		},
		// A virtual-focus submenu's keyboard opening is orchestrated by its navigation wrapper based
		// on both menus' orientations; the generic arrow-key opening would also react to the parent's
		// forwarded cross-axis keys while closed.
		openOnArrowKeyDown: parent.type !== 'context-menu' && !(virtualFocus && isSubmenu),
		externalTree: !virtualFocus && nested ? floatingTreeRoot : undefined,
		nestedReturnFocusRef: parentMenuStore?.context.virtualFocusRef,
		focusItemOnHover: highlightItemOnHover,
		resetOnPointerLeave,
	}));

	function onTyping(nextTyping: boolean) {
		store.context.typingRef.current = nextTyping;
	}

	const typeahead = useTypeahead(floatingRootContext, () => ({
		// Under virtual focus the input owns typing, so typeahead would race the filter query.
		enabled: !disabled && !virtualFocus,
		listRef: store.context.itemLabels,
		elementsRef: store.context.itemDomElements,
		activeIndex,
		resetMs: TYPEAHEAD_RESET_MS,
		onMatch: (index, event) => {
			if (open && index !== activeIndex) {
				store.setActiveIndex(index, REASONS.keyboard, event);
			}
		},
		onTyping,
	}));

	let lastHighlightIndex = -1;

	// Runs when `activeIndex` commits and again when the item registry settles, since an index
	// can come to point at a different element while its value stays the same.
	function syncHighlightedItem() {
		const index = store.state.activeIndex;
		const item =
			index === null ? undefined : (store.context.itemDomElements.current[index] ?? undefined);
		// An item removed in this commit stays registered until the list flushes, which calls back
		// here with the settled registry.
		if (item?.isConnected === false) {
			return;
		}

		const itemIndex = item === undefined ? -1 : index!;
		if (lastHighlightIndex === itemIndex && store.context.reportedItem === item) {
			return;
		}

		lastHighlightIndex = itemIndex;
		store.context.reportedItem = item;
		// Only virtual focus renders from the highlighted element. Publishing it in every menu would
		// notify each item's subscription on every highlight change.
		if (untrack(() => virtualFocus)) {
			store.set('highlightedItem', item);
		}
		// The tag left by the write that produced this committed value.
		const { highlightReason, highlightEvent } = store.context;
		store.context.highlightReason = REASONS.none;
		store.context.highlightEvent = undefined;
		const onItemHighlighted = untrack(() => props.onItemHighlighted);
		if (!onItemHighlighted) {
			return;
		}
		onItemHighlighted(
			item,
			createGenericEventDetails(highlightReason, highlightEvent, {
				label:
					item === undefined
						? undefined
						: (store.context.itemLabels.current[itemIndex] ?? undefined),
			}),
		);
	}

	useIsoLayoutEffect(
		() => {
			syncHighlightedItem();
		},
		() => [activeIndex],
	);

	// Under virtual focus an element inside the popup holds real focus, so it takes the
	// navigation's reference props (`aria-activedescendant` and the key handling) and the trigger
	// keeps only the props that open the menu.
	const openTriggerProps = $derived.by(() => {
		if (!virtualFocus) {
			return listNavigation.reference;
		}
		const trigger = listNavigation.trigger;
		if (!trigger) {
			return EMPTY_OBJECT;
		}
		// Focusing the trigger while the menu is open must not seed the virtual highlight. This can
		// happen before a pointer press closes the menu in Safari.
		const { onfocusin: _onfocusin, ...rest } = trigger;
		return rest;
	});

	store.useSyncedValue('inputProps', () =>
		virtualFocus ? (listNavigation.reference ?? EMPTY_OBJECT) : EMPTY_OBJECT,
	);

	const activeTriggerProps = $derived.by(() => {
		const mergedProps = mergeProps(
			typeahead.reference,
			openTriggerProps,
			dismiss.reference,
			{
				onmousemove() {
					store.set('allowMouseEnter', true);
				},
			},
			interactionType.triggerProps,
		);

		mergedProps['aria-haspopup'] = 'menu';
		mergedProps['aria-expanded'] = open;

		return mergedProps;
	});

	const inactiveTriggerProps = $derived.by(() => {
		const mergedProps = mergeProps(
			listNavigation.trigger,
			dismiss.trigger,
			interactionType.triggerProps,
		);

		mergedProps['aria-haspopup'] = 'menu';
		mergedProps['aria-expanded'] = false;

		return mergedProps;
	});

	// The initial render has no store subscribers yet. Seed these props before triggers render so
	// the synchronization effect doesn't make every trigger render twice in the first commit.
	untrack(() => store.update({ inactiveTriggerProps }));

	const popupProps = $derived(
		mergeProps(
			FOCUSABLE_POPUP_PROPS,
			{
				onmousemove() {
					store.set('allowMouseEnter', true);
					if (parent.type === 'menu') {
						store.set('hoverEnabled', false);
					}
				},
				onclick() {
					if (store.select('hoverEnabled')) {
						store.set('hoverEnabled', false);
					}
				},
				onkeydown(event: KeyboardEvent) {
					// The Menubar's CompositeRoot captures keyboard events via
					// event delegation. This works well when Menu.Root is nested inside Menubar,
					// but with detached triggers we need to manually forward the event to the CompositeRoot.
					const relay = store.select('keyboardEventRelay');
					if (relay && !event.cancelBubble) {
						relay(event);
					}
				},
			},
			typeahead.floating,
			listNavigation.floating,
			dismiss.floating,
		),
	);

	const itemProps = $derived(listNavigation.item ?? EMPTY_OBJECT);

	usePopupInteractionProps(store, () => ({
		activeTriggerProps,
		inactiveTriggerProps,
		popupProps,
		itemProps,
	}));

	const context: MenuRootContext<Payload> = {
		store,
		get parent() {
			return parentFromContext;
		},
		get orientation() {
			return orientation;
		},
		get loopFocus() {
			return loopFocus;
		},
		get allowEscape() {
			return allowEscape;
		},
		defaultFloatingId,
		setRenderedFloatingId(id) {
			renderedFloatingId = id;
		},
		get virtualFocus() {
			return virtualFocus;
		},
		get parentVirtualFocus() {
			return parentVirtualFocus;
		},
		syncHighlightedItem,
	};

	setMenuRootContext(context as unknown as MenuRootContext);

	const isTreeRoot = untrack(() => parent.type === undefined || parent.type === 'context-menu');
</script>

{#snippet content()}
	{#if props.handle}
		<PopupHandleAttachment handle={props.handle} {store} />
	{/if}
	{@render props.children?.({ payload })}
{/snippet}

{#if isTreeRoot}
	<!-- set up a FloatingTree to provide the context to nested menus -->
	<FloatingTree externalTree={floatingTreeRoot}>
		{@render content()}
	</FloatingTree>
{:else}
	{@render content()}
{/if}
