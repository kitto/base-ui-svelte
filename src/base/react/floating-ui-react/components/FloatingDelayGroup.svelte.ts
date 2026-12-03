// Svelte port of packages/react/src/floating-ui-react/components/FloatingDelayGroup.tsx @ v1.9.0
// The context and `useDelayGroup` live here; the provider is FloatingDelayGroup.component.svelte.
// Svelte: `isInstantPhase` is read through a getter on the returned object, and the options come
// through a getter. Call `useDelayGroup` during component init.
import { getContext, setContext } from 'svelte';
import { Timeout } from '../../../utils/useTimeout.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { getDelay } from '../hooks/useHoverShared.js';
import type { FloatingRootContext, Delay } from '../types.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import { REASONS } from '../../internals/reasons.js';

interface RefObject<T> {
	current: T;
}

export interface FloatingDelayGroupContextValue {
	hasProvider: boolean;
	timeoutMs: number;
	delayRef: RefObject<Delay>;
	initialDelayRef: RefObject<Delay>;
	timeout: Timeout;
	currentIdRef: RefObject<string | null | undefined>;
	currentContextRef: RefObject<{
		onOpenChange: (open: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void;
		setIsInstantPhase: (value: boolean) => void;
	} | null>;
}

const FloatingDelayGroupContext = Symbol('FloatingDelayGroupContext');

const DEFAULT_CONTEXT: FloatingDelayGroupContextValue = {
	hasProvider: false,
	timeoutMs: 0,
	delayRef: { current: 0 },
	initialDelayRef: { current: 0 },
	timeout: new Timeout(),
	currentIdRef: { current: null },
	currentContextRef: { current: null },
};

/** Svelte: `timeoutMs` is read through a getter so a provider's later value is seen. */
export function setFloatingDelayGroupContext(value: FloatingDelayGroupContextValue) {
	setContext(FloatingDelayGroupContext, value);
}

function resetDelayRef(delayRef: RefObject<Delay>, initialDelayRef: RefObject<Delay>) {
	delayRef.current = initialDelayRef.current;
}

interface UseDelayGroupOptions {
	/**
	 * Whether the trigger this hook is used in has opened the tooltip.
	 */
	open: boolean;
}

export interface UseDelayGroupReturn {
	/**
	 * The id of the floating element keeping the delay group active.
	 */
	activeIdRef: RefObject<string | null | undefined>;
	/**
	 * The delay reference object.
	 */
	delayRef: RefObject<Delay>;
	/**
	 * Whether animations should be removed.
	 */
	readonly isInstantPhase: boolean;
	/**
	 * Whether a `<FloatingDelayGroup>` provider is present.
	 */
	hasProvider: boolean;
}

/**
 * Enables grouping when called inside a component that's a child of a
 * `FloatingDelayGroup`.
 * @see https://floating-ui.com/docs/FloatingDelayGroup
 * @internal
 */
export function useDelayGroup(
	storeOrGetter: FloatingRootContext | (() => FloatingRootContext),
	getOptions: () => UseDelayGroupOptions = () => ({ open: false }),
): UseDelayGroupReturn {
	// Svelte port: a getter lets a trigger follow a handle's store when a Root attaches its own.
	const getStore = typeof storeOrGetter === 'function' ? storeOrGetter : () => storeOrGetter;
	const store = $derived(getStore());
	const open = $derived(getOptions().open);
	const floatingId = $derived(store.useState('floatingId'));

	const groupContext =
		getContext<FloatingDelayGroupContextValue | undefined>(FloatingDelayGroupContext) ??
		DEFAULT_CONTEXT;
	const { currentIdRef, delayRef, initialDelayRef, currentContextRef, hasProvider, timeout } =
		groupContext;

	let isInstantPhase = $state(false);
	/** The group context this hook last set, so its cleanup can tell it from a replacement's. */
	let ownContext: (typeof currentContextRef)['current'] = null;
	function setIsInstantPhase(value: boolean) {
		isInstantPhase = value;
	}
	const openRef = { current: false };

	useIsoLayoutEffect(
		() => {
			openRef.current = open;
		},
		() => [open],
	);

	useIsoLayoutEffect(
		() => {
			const timeoutMs = groupContext.timeoutMs;

			function unset() {
				currentContextRef.current?.setIsInstantPhase(false);
				currentIdRef.current = null;
				currentContextRef.current = null;
				delayRef.current = initialDelayRef.current;
				timeout.clear();
			}

			if (!currentIdRef.current) {
				return undefined;
			}

			if (!open && currentIdRef.current === floatingId) {
				setIsInstantPhase(false);

				if (timeoutMs) {
					const closingId = floatingId;
					timeout.start(timeoutMs, () => {
						// If another tooltip has taken over the group, skip resetting.
						if (
							store.select('open') ||
							(currentIdRef.current && currentIdRef.current !== closingId)
						) {
							return;
						}
						unset();
					});
					return () => {
						if (openRef.current || currentIdRef.current !== closingId) {
							timeout.clear();
						}
					};
				}

				unset();
			}

			return undefined;
		},
		() => [open, floatingId, groupContext.timeoutMs, store],
	);

	useIsoLayoutEffect(
		() => {
			if (!open) {
				return;
			}

			const prevContext = currentContextRef.current;
			const prevId = currentIdRef.current;

			// A new tooltip is opening, so cancel any pending timeout that would reset
			// the group's delay back to the initial value.
			timeout.clear();
			ownContext = { onOpenChange: store.setOpen, setIsInstantPhase };
			currentContextRef.current = ownContext;
			currentIdRef.current = floatingId;
			delayRef.current = {
				open: 0,
				close: getDelay(initialDelayRef.current, 'close'),
			};

			if (prevId !== null && prevId !== floatingId) {
				setIsInstantPhase(true);
				prevContext?.setIsInstantPhase(true);
				prevContext?.onOpenChange(false, createChangeEventDetails(REASONS.none));
			} else {
				setIsInstantPhase(false);
				prevContext?.setIsInstantPhase(false);
			}
		},
		() => [open, floatingId, store],
	);

	useIsoLayoutEffect(
		() => {
			const id = floatingId;
			return () => {
				// Svelte: a keyed replacement with an outro registers before this hook is torn down,
				// under the same floatingId, so clear the group only while it still holds the
				// context this hook set.
				if (currentIdRef.current === id && currentContextRef.current === ownContext) {
					currentContextRef.current = null;

					if (!openRef.current) {
						return;
					}

					currentIdRef.current = null;
					resetDelayRef(delayRef, initialDelayRef);
					timeout.clear();
				}
			};
		},
		() => [floatingId],
	);

	return {
		activeIdRef: currentIdRef,
		hasProvider,
		delayRef,
		get isInstantPhase() {
			return isInstantPhase;
		},
	};
}
