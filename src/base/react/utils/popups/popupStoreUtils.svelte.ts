// Ported from mui/base-ui packages/react/src/utils/popups/popupStoreUtils.ts @ v1.9.0
//
// Svelte: hooks take getters where Base UI takes render-time values, and must be called during
// component init. React dependency arrays become the second argument of `useIsoLayoutEffect`.
// `PopupHandleAttachment` is the component PopupHandleAttachment.svelte.
import { flushSync, untrack } from 'svelte';
import type { ReactStore } from '../../../utils/store/index.js';
import { EMPTY_OBJECT } from '../../../utils/empty.js';
import type { InteractionType } from '../../../utils/useEnhancedClickHandler.js';
import { useId } from '../../../utils/useId.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { FOCUSABLE_ATTRIBUTE } from '../../floating-ui-react/utils/constants.js';
import { provideReactTreeScope } from '../../floating-ui-react/utils/reactTreeScope.js';
import { useFloatingParentNodeId } from '../../floating-ui-react/components/FloatingTree.svelte.js';
import { useSyncedFloatingRootContext } from '../../floating-ui-react/hooks/useSyncedFloatingRootContext.svelte.js';
import type { SyncedFloatingRootContextStore } from '../../floating-ui-react/hooks/useSyncedFloatingRootContext.svelte.js';
import { useUnmountAfterClose } from '../../internals/useUnmountAfterClose.svelte.js';
import type { HTMLProps } from '../../internals/types.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';
import type * as React from '../../../shims/react.js';
import type {
	PopupStoreState,
	PopupStoreContext,
	popupStoreSelectors,
	PopupTriggerDataStore,
} from './store.js';

export const FOCUSABLE_POPUP_PROPS = {
	tabindex: -1,
	[FOCUSABLE_ATTRIBUTE]: '',
} satisfies HTMLProps<HTMLElement> & Record<typeof FOCUSABLE_ATTRIBUTE, string>;

/**
 * Returns the default `initialFocus` resolver for a popup. When opened by touch it focuses the
 * popup element itself to prevent the virtual keyboard from opening (required for Android
 * specifically; iOS handles this automatically). Otherwise it falls back to the default behavior.
 */
export function createDefaultInitialFocus(popupRef: React.RefObject<HTMLElement | null>) {
	return (interactionType: InteractionType) =>
		interactionType === 'touch' ? popupRef.current : true;
}

type PopupStoreWithOpen<
	State extends PopupStoreState<unknown>,
	SetOpenEventDetails extends BaseUIChangeEventDetails<string>,
> = PopupTriggerDataStore<State> &
	Pick<SyncedFloatingRootContextStore<State>, 'useSyncedValue'> & {
		setOpen(open: boolean, eventDetails: SetOpenEventDetails): void;
	};

/**
 * The subset of a popup handle that a Root needs to bind its store to. Both the real handle classes
 * and any test double satisfy it.
 */
export interface PopupRootStoreHandle<Store> {
	attachStore(store: Store): () => void;
}

/**
 * Creates and owns a popup store on behalf of a Root part. The store is created exactly once, with
 * controlled props and root state synced separately after creation. Sets up the synced floating
 * root context and returns the store.
 *
 * @param createStore Factory that builds the store. Called exactly once, receiving the floating id
 * and whether the popup is nested inside another floating element, both resolved on the first render.
 * @param treatPopupAsFloatingElement Whether the popup element is passed to Floating UI as the
 * floating element instead of the default positioner.
 * @param generatedId Svelte port: the Root's `$props.id()`, for an SSR-stable floating id.
 */
export function usePopupRootStore<
	State extends PopupStoreState<unknown>,
	SetOpenEventDetails extends BaseUIChangeEventDetails<string>,
	Store extends PopupStoreWithOpen<State, SetOpenEventDetails>,
>(
	createStore: (floatingId: string | undefined, nested: boolean) => Store,
	treatPopupAsFloatingElement = false,
	generatedId?: string,
): Store {
	const floatingId = useId(undefined, undefined, generatedId);
	const nested = useFloatingParentNodeId() != null;
	// Svelte: stands in for React's event bubbling through portals (see reactTreeScope.ts).
	provideReactTreeScope();

	const store = createStore(floatingId, nested);

	useSyncedFloatingRootContext(() => ({
		popupStore: store,
		treatPopupAsFloatingElement,
		floatingRootContext: store.state.floatingRootContext,
		floatingId,
		nested,
		onOpenChange: store.setOpen,
	}));

	return store;
}

function syncTriggerCount(store: PopupTriggerDataStore<PopupStoreState<unknown>>) {
	const triggerCount = store.context.triggerElements.size;
	if (store.select('open') && store.state.triggerCount !== triggerCount) {
		store.set('triggerCount', triggerCount);
	}
}

/**
 * Returns a stable callback ref that registers/unregisters the trigger element in the store.
 *
 * Stable so a downstream ref merger that retains the callback it was first given still reaches the
 * trigger's current store. The registration is tracked as a `(store, id, element)` triple, so
 * unregistering targets the store the element was actually registered in.
 *
 * Since the callback never changes, the caller must re-run it from a layout effect keyed on
 * `[store, id]` to migrate an already-registered element.
 *
 * @param getId Id of the trigger.
 * @param getStore The Store instance where the trigger should be registered.
 */
export function useTriggerRegistration<State extends PopupStoreState<unknown>>(
	getId: () => string | undefined,
	getStore: () => PopupTriggerDataStore<State>,
) {
	let registration: {
		store: PopupTriggerDataStore<State>;
		id: string;
		element: Element;
	} | null = null;

	return (element: Element | null) => {
		untrack(() => {
			const id = getId();
			const store = getStore();

			if (registration !== null) {
				if (
					registration.element === element &&
					registration.store === store &&
					registration.id === id
				) {
					// Already registered where it belongs, so the caller's migration effect is free on mount.
					return;
				}

				const previous = registration;
				registration = null;
				const registeredStore = previous.store;
				if (registeredStore.context.triggerElements.getById(previous.id) === previous.element) {
					registeredStore.context.triggerElements.delete(previous.id);
					syncTriggerCount(registeredStore);
				}
			}

			if (element !== null && id !== undefined) {
				registration = { store, id, element };
				store.context.triggerElements.add(id, element);
				syncTriggerCount(store);
			}
		});
	};
}

type PopupOpenState = Pick<
	PopupStoreState<unknown>,
	| 'open'
	| 'preventUnmountingOnClose'
	| 'activeTriggerId'
	| 'activeTriggerElement'
	| 'openedWithoutTrigger'
>;

export function createPopupOpenState(
	state: PopupOpenState,
	open: boolean,
	trigger: Element | undefined,
	preventUnmountOnClose = false,
): PopupOpenState {
	let preventUnmountingOnClose = state.preventUnmountingOnClose;
	if (open) {
		// Opening starts a new close cycle, so clear any previous request to keep the popup mounted.
		preventUnmountingOnClose = false;
	} else if (preventUnmountOnClose) {
		preventUnmountingOnClose = true;
	}

	const triggerId = trigger?.id ?? null;
	let activeTriggerId = state.activeTriggerId;
	let activeTriggerElement = state.activeTriggerElement;

	// If a popup is closing, the `trigger` may be undefined.
	// We want to keep the previous value so that exit animations are played and focus is returned correctly.
	if (triggerId || open) {
		activeTriggerId = triggerId;
		activeTriggerElement = trigger ?? null;
	}

	return {
		open,
		preventUnmountingOnClose,
		activeTriggerId,
		activeTriggerElement,
		// An open request without a trigger (a handle's `open(null)` or `openWithPayload()`) must not
		// be reassociated with a lone registered trigger later on. Controlled and default opens never
		// pass through here, so they keep claiming a lone trigger. A close request keeps the flag: a
		// controlled root may decline it and stay open, so the Root clears the flag only once the
		// popup is effectively closed.
		openedWithoutTrigger: open ? trigger == null : state.openedWithoutTrigger,
	};
}

export function attachPreventUnmountOnClose(eventDetails: { preventUnmountOnClose(): void }) {
	let preventUnmountOnClose = false;

	eventDetails.preventUnmountOnClose = () => {
		preventUnmountOnClose = true;
	};

	return () => preventUnmountOnClose;
}

/**
 * Runs the shared open-change sequence for a popup store: notifies `onOpenChange`,
 * honors cancellation, dispatches the floating root change, maps the reason to an
 * `instantType`, and commits the state update (synchronously for hover so
 * `getAnimations()` observes it). Stores supply their own differences via
 * `extraState` (e.g. the last change reason) and `onBeforeDispatch` (e.g. updating
 * inline-rect coordinates).
 */
export function applyPopupOpenChange<
	State extends PopupStoreState<unknown> & {
		instantType?: 'delay' | 'dismiss' | 'focus' | undefined;
	},
	EventDetails extends BaseUIChangeEventDetails<string>,
	ExtraKey extends keyof State = never,
>(
	store: {
		readonly context: Pick<PopupStoreContext<EventDetails>, 'onOpenChange'>;
		readonly state: State;
		update<const Key extends keyof State>(state: Pick<State, Key>): void;
	},
	nextOpen: boolean,
	eventDetails: EventDetails & { preventUnmountOnClose(): void },
	options: {
		onBeforeDispatch?: (() => void) | undefined;
		extraState?: Pick<State, ExtraKey> | undefined;
	} = {},
): void {
	const reason = eventDetails.reason;
	const isHover = reason === REASONS.triggerHover;
	const isFocusOpen = nextOpen && reason === REASONS.triggerFocus;
	const isDismissClose =
		!nextOpen && (reason === REASONS.triggerPress || reason === REASONS.escapeKey);

	const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(eventDetails);

	store.context.onOpenChange?.(nextOpen, eventDetails);

	if (eventDetails.isCanceled) {
		return;
	}

	options.onBeforeDispatch?.();

	store.state.floatingRootContext.dispatchOpenChange(nextOpen, eventDetails);

	const changeState = () => {
		const popupOpenState = createPopupOpenState(
			store.state,
			nextOpen,
			eventDetails.trigger,
			shouldPreventUnmountOnClose(),
		);

		const updatedState = { ...options.extraState, ...popupOpenState } as Pick<
			State,
			keyof PopupOpenState | ExtraKey | 'instantType'
		>;

		if (isFocusOpen) {
			updatedState.instantType = 'focus';
		} else if (isDismissClose) {
			updatedState.instantType = 'dismiss';
		} else if (isHover) {
			updatedState.instantType = undefined;
		}

		store.update(updatedState);
	};

	if (isHover) {
		// Flush synchronously for hover so `node.getAnimations()` sees the new state.
		changeState();
		flushSync();
	} else {
		changeState();
	}
}

/**
 * Sets up trigger data forwarding to the store.
 *
 * @param getTriggerId Id of the trigger.
 * @param triggerElementRef Ref for the trigger DOM element.
 * @param getStore The Store instance managing the popup state.
 * @param getStateUpdates State updates to apply when the trigger is active.
 */
export function useTriggerDataForwarding<
	State extends PopupStoreState<unknown>,
	const Key extends keyof Omit<State, 'activeTriggerId' | 'activeTriggerElement'>,
>(
	getTriggerId: () => string | undefined,
	triggerElementRef: React.RefObject<Element | null>,
	getStore: () => PopupTriggerDataStore<State>,
	getStateUpdates: () => Pick<State, Key>,
) {
	const isMountedByThisTrigger = () => getStore().useState('isMountedByTrigger', getTriggerId());

	const baseRegisterTrigger = useTriggerRegistration(getTriggerId, getStore);

	// Applies trigger-owned state (active-trigger ownership and payload) when the trigger registers.
	const applyTriggerData = (element: Element) => {
		untrack(() => {
			const store = getStore();
			const triggerId = getTriggerId();
			const stateUpdates = getStateUpdates();
			const open = store.select('open');
			const activeTriggerId = store.select('activeTriggerId');

			if (activeTriggerId === triggerId) {
				const changes = {
					activeTriggerElement: element,
					...(open ? stateUpdates : null),
				} as Pick<Readonly<State>, Key | 'activeTriggerElement'>;
				store.update(changes);
				return;
			}

			if (activeTriggerId == null && open && !store.state.openedWithoutTrigger) {
				// If a popup is already open, a detached trigger can mount before any active trigger
				// has been established. Claim the first registered trigger so trigger-owned focus
				// management and ARIA relationships work. A popup opened deliberately without a trigger
				// stays unassociated so the trigger's `payload` does not replace the programmatic one.
				const changes = {
					activeTriggerId: triggerId ?? null,
					activeTriggerElement: element,
					...stateUpdates,
				} as Pick<Readonly<State>, Key | 'activeTriggerId' | 'activeTriggerElement'>;
				store.update(changes);
			}
		});
	};

	// Stable, so the merged ref on the rendered element keeps its identity for the trigger's whole
	// lifetime.
	const registerTrigger = (element: Element | null) => {
		baseRegisterTrigger(element);
		if (element) {
			applyTriggerData(element);
		}
	};

	// A stable ref does not re-fire on a store or id change, so migrate here instead: unregister from
	// the previous store, then register the element the trigger still renders into the current one.
	useIsoLayoutEffect(
		() => {
			registerTrigger(triggerElementRef.current);
			return () => registerTrigger(null);
		},
		() => [getStore(), getTriggerId()],
	);

	useIsoLayoutEffect(
		() => {
			if (isMountedByThisTrigger()) {
				const changes = {
					activeTriggerElement: triggerElementRef.current,
					...getStateUpdates(),
				} as Pick<Readonly<State>, Key | 'activeTriggerElement'>;
				getStore().update(changes);
			}
		},
		() => [isMountedByThisTrigger(), getStore(), ...Object.values(getStateUpdates())],
	);

	return { registerTrigger, isMountedByThisTrigger };
}

/**
 * Keeps trigger registration state synchronized while the popup is open.
 *
 * When a popup opens without an explicit trigger id and exactly one trigger is registered, that
 * trigger is claimed as the active trigger, unless the open request deliberately carried no trigger
 * (`openedWithoutTrigger`). When the active trigger id is still registered but its
 * element changed, the active element is refreshed. When the active trigger id is missing from the
 * registry but the same element is still registered under a different id (e.g. the rendered trigger
 * carries its own DOM `id` that differs from Base UI's internal trigger id), the active id is
 * reassociated to the registered id instead of being treated as lost. When the active trigger
 * unregisters, the default path preserves existing ownership so non-closing popup families do not
 * silently claim a different trigger while staying open.
 *
 * If `closeOnActiveTriggerUnmount` is enabled, unregistering a previously resolved active trigger
 * requests a close after a microtask so a same-tick replacement trigger with the same id can
 * register first. An active trigger id that has not matched a registered trigger yet is treated as
 * pending and does not request a close.
 *
 * This should be called on the Root part.
 *
 * @param store The Store instance managing the popup state.
 * @param getOptions Options for active trigger unmount behavior.
 */
export function useImplicitActiveTrigger<State extends PopupStoreState<unknown>>(
	store: PopupStoreWithOpen<State, BaseUIChangeEventDetails<typeof REASONS.none>>,
	getOptions: () => {
		closeOnActiveTriggerUnmount?: boolean | undefined;
	} = () => ({}),
) {
	// Distinguishes a trigger that unmounted from a new active trigger that has not hydrated yet.
	let resolvedActiveTriggerId: string | null = null;

	useIsoLayoutEffect(
		() => {
			const open = store.select('open');
			const { closeOnActiveTriggerUnmount = false } = getOptions();
			if (!open) {
				resolvedActiveTriggerId = null;
				if (store.state.triggerCount !== 0) {
					store.set('triggerCount', 0);
				}
				// The flag is cleared only here, once the popup is effectively closed: a controlled root may
				// decline a close request and stay open, and a controlled close never reaches
				// `createPopupOpenState` at all.
				if (store.state.openedWithoutTrigger) {
					store.set('openedWithoutTrigger', false);
				}
				return;
			}

			const triggerCount = store.context.triggerElements.size;
			const stateUpdates = {} as Pick<
				State,
				'triggerCount' | 'activeTriggerId' | 'activeTriggerElement'
			>;

			if (store.state.triggerCount !== triggerCount) {
				stateUpdates.triggerCount = triggerCount;
			}

			const currentActiveTriggerId = store.select('activeTriggerId');
			let lostActiveTriggerId: string | null = null;

			if (currentActiveTriggerId) {
				const activeTriggerElement = store.context.triggerElements.getById(currentActiveTriggerId);
				if (!activeTriggerElement) {
					for (const [triggerId, triggerElement] of store.context.triggerElements.entries()) {
						if (triggerElement === store.state.activeTriggerElement) {
							stateUpdates.activeTriggerId = triggerId;
							stateUpdates.activeTriggerElement = triggerElement;
							resolvedActiveTriggerId = triggerId;
							break;
						}
					}

					if (stateUpdates.activeTriggerId === undefined) {
						if (resolvedActiveTriggerId === currentActiveTriggerId) {
							lostActiveTriggerId = currentActiveTriggerId;
						} else {
							resolvedActiveTriggerId = null;
						}
					}
				} else {
					resolvedActiveTriggerId = currentActiveTriggerId;
					if (activeTriggerElement !== store.state.activeTriggerElement) {
						stateUpdates.activeTriggerElement = activeTriggerElement;
					}
				}
			} else {
				resolvedActiveTriggerId = null;
			}

			if (
				!lostActiveTriggerId &&
				!currentActiveTriggerId &&
				!store.state.openedWithoutTrigger &&
				triggerCount === 1
			) {
				const iteratorResult = store.context.triggerElements.entries().next();
				if (!iteratorResult.done) {
					const [implicitTriggerId, implicitTriggerElement] = iteratorResult.value;
					stateUpdates.activeTriggerId = implicitTriggerId;
					stateUpdates.activeTriggerElement = implicitTriggerElement;
					resolvedActiveTriggerId = implicitTriggerId;
				}
			}

			if (
				stateUpdates.triggerCount !== undefined ||
				stateUpdates.activeTriggerId !== undefined ||
				stateUpdates.activeTriggerElement !== undefined
			) {
				store.update(stateUpdates);
			}

			if (lostActiveTriggerId) {
				if (closeOnActiveTriggerUnmount) {
					// Defer so a same-tick replacement trigger with the same id can register first.
					queueMicrotask(() => {
						if (
							store.select('open') &&
							store.select('activeTriggerId') === lostActiveTriggerId &&
							!store.context.triggerElements.getById(lostActiveTriggerId)
						) {
							const eventDetails = createChangeEventDetails(REASONS.none);
							store.setOpen(false, eventDetails);
							// If closing is canceled, keep the previous active trigger ownership for the
							// still-open popup instead of claiming another trigger implicitly.
							if (!eventDetails.isCanceled) {
								store.update({
									activeTriggerId: null,
									activeTriggerElement: null,
								} as Pick<State, 'activeTriggerId' | 'activeTriggerElement'>);
							}
						}
					});
				}
			}
		},
		() => [
			store.useState('open'),
			store.useState('triggerCount'),
			store.useState('activeTriggerId'),
			store.useState('activeTriggerElement'),
			getOptions().closeOnActiveTriggerUnmount,
		],
	);
}

/**
 * Manages the mounted state of the popup.
 * Sets up the transition status listeners and handles unmounting when needed.
 * Updates the `mounted`, `transitionStatus`, and `preventUnmountingOnClose` states in the store.
 *
 * @param getOpen Whether the popup is open.
 * @param store The Store instance managing the popup state.
 * @param onUnmount Optional callback to be called when the popup is unmounted.
 * @param animateInitialOpen Whether a popup that mounts already open should still play its enter
 *   transition. Defaults to `false`, so content that was open on the first render (a `defaultOpen`
 *   popup on page load, SSR'd markup) appears without animating. Opt in for popups whose subtree
 *   only mounts in response to something the user did, such as a submenu inside a menu popup.
 *
 * @returns A function to forcibly unmount the popup. It is a no-op once the popup is already
 *   unmounted, so calling it after the automatic unmount doesn't repeat the completion callback.
 */
export function useOpenStateTransitions<State extends PopupStoreState<unknown>>(
	getOpen: () => boolean,
	store: ReactStore<State, PopupStoreContext<never>, typeof popupStoreSelectors>,
	onUnmount?: () => void,
	animateInitialOpen?: boolean,
) {
	const result = useUnmountAfterClose(() => ({
		open: getOpen(),
		ref: store.context.popupRef,
		preventUnmountOnClose: store.useState('preventUnmountingOnClose'),
		setPreventUnmountOnClose: (preventUnmountOnClose) =>
			store.set('preventUnmountingOnClose', preventUnmountOnClose),
		animateInitialOpen,
		onUnmount() {
			store.update({
				activeTriggerId: null,
				activeTriggerElement: null,
				mounted: false,
				preventUnmountingOnClose: false,
			} as Pick<
				State,
				'activeTriggerId' | 'activeTriggerElement' | 'mounted' | 'preventUnmountingOnClose'
			>);
			onUnmount?.();
			store.context.onOpenChangeComplete?.(false);
		},
	}));

	// Seed the Root-owned store before parts subscribe, matching the hook's initial mounted state.
	// Otherwise, an initially open Root looks like a reopen until the effect syncs the store.
	untrack(() => store.set('mounted', result.mounted));

	store.useSyncedValues(
		() =>
			({
				mounted: result.mounted,
				transitionStatus: result.transitionStatus,
			}) as Pick<State, 'mounted' | 'transitionStatus'>,
	);

	return {
		forceUnmount: result.forceUnmount,
		get transitionStatus() {
			return result.transitionStatus;
		},
	};
}

type PopupInteractionPropKey = 'activeTriggerProps' | 'inactiveTriggerProps' | 'popupProps';

export function usePopupInteractionProps<
	State extends PopupStoreState<unknown>,
	const Key extends keyof State,
>(
	store: ReactStore<State, PopupStoreContext<never>, typeof popupStoreSelectors>,
	getStatePart: () => Pick<State, Key | PopupInteractionPropKey>,
) {
	store.useSyncedValues(getStatePart);

	useIsoLayoutEffect(
		() => () => {
			store.update({
				activeTriggerProps: EMPTY_OBJECT,
				inactiveTriggerProps: EMPTY_OBJECT,
				popupProps: EMPTY_OBJECT,
			} as Pick<State, PopupInteractionPropKey>);
		},
		() => [],
	);
}

export function usePopupRootSync<
	State extends PopupStoreState<unknown> & {
		openMethod: InteractionType | null;
	},
>(
	store: ReactStore<State, PopupStoreContext<never>, typeof popupStoreSelectors>,
	getOpen: () => boolean,
) {
	useIsoLayoutEffect(
		() => {
			if (!getOpen() && store.state.openMethod !== null) {
				store.set('openMethod', null);
			}
		},
		() => [getOpen()],
	);

	useIsoLayoutEffect(
		() => () => {
			if (store.state.openMethod !== null) {
				store.set('openMethod', null);
			}
		},
		() => [],
	);
}
