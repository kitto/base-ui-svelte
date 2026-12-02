// Ported from mui/base-ui packages/react/src/utils/usePopupViewport.tsx @ v1.9.0
// Svelte: parameters come through a getter, and the hook cannot return elements. It returns the
// state and the container bindings, and `PopupViewportContent.svelte` renders the current and
// previous containers from them.
//
// PORT: Base UI clones the current container after every render so the clone holds the last
// rendered content when the trigger changes. Here the clone is taken in a pre-update effect that
// runs when the active trigger, payload or open state changes, which is before the new content is
// drawn. That is the same snapshot without cloning on every update.
import { flushSync, untrack } from 'svelte';
import { useAnimationFrame } from '../../utils/useAnimationFrame.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { ownerDocument } from '../../utils/owner.js';
import type { ReactStore } from '../../utils/store/Store.svelte.js';
import { useAnimationsFinished } from '../internals/useAnimationsFinished.js';
import type { StateAttributesMapping } from '../internals/getStateAttributesProps.js';
import { usePopupAutoResize } from './usePopupAutoResize.svelte.js';
import type { Dimensions } from '../floating-ui-react/types.js';
import type { Side } from '../internals/useAnchorPositioning.svelte.js';
import { useDirection } from '../internals/direction-context/DirectionContext.svelte.js';
import { adaptiveOrigin } from './adaptiveOriginMiddleware.js';
import * as CommonViewportDataAttributes from './CommonViewportDataAttributes.js';

export const popupViewportStateMapping: StateAttributesMapping<{
	activationDirection: string | undefined;
}> = {
	activationDirection: (value) =>
		value
			? {
					[CommonViewportDataAttributes.activationDirection]: value,
				}
			: null,
};

export interface PopupViewportState {
	/**
	 * Direction from which the popup was activated, used for directional animations.
	 */
	activationDirection: string | undefined;
	/**
	 * Whether the viewport is currently transitioning between contents.
	 */
	transitioning: boolean;
}

type PopupViewportStore = Pick<ReactStore<any, any, any>, 'useState' | 'set'>;

export interface UsePopupViewportParameters {
	/**
	 * Popup store instance for accessing shared popup state.
	 */
	store: PopupViewportStore;
	/**
	 * Side of the positioner relative to the trigger.
	 */
	side: Side;
}

export interface UsePopupViewportResult {
	/** Viewport state used for data attributes and render prop styling. */
	readonly state: PopupViewportState;
	/** Whether the previous content is shown next to the current content. */
	readonly transitioning: boolean;
	/** Remounts the current content when it changes. */
	readonly currentContentKey: string;
	readonly previousContentDimensions: Dimensions | null;
	readonly showStartingStyleAttribute: boolean;
	/** Ref callback for the current container. */
	currentContainerRef: (node: HTMLDivElement | null) => void;
	/** Ref callback for the previous container. */
	previousContainerRef: (node: HTMLDivElement | null) => void;
}

/**
 * Builds morphing viewport containers for popups that animate between trigger-based content.
 * Handles previous-content snapshots, auto-resize, and state attributes for transitions.
 * Call during component init.
 */
export function usePopupViewport(
	getParameters: () => UsePopupViewportParameters,
): UsePopupViewportResult {
	const parameters = $derived(getParameters());
	const store = untrack(() => parameters.store);

	const direction = useDirection();

	const activeTrigger = $derived(store.useState('activeTriggerElement') as Element | null);
	const activeTriggerId = $derived(store.useState('activeTriggerId') as string | null);
	const open = $derived(store.useState('open') as boolean);
	const payload = $derived(store.useState('payload') as unknown);
	const mounted = $derived(store.useState('mounted') as boolean);
	const popupElement = $derived(store.useState('popupElement') as HTMLElement | null);
	const positionerElement = $derived(store.useState('positionerElement') as HTMLElement | null);

	const previousActiveTrigger = usePreviousValue(() => (open ? activeTrigger : null));
	// Remount current content on trigger changes (and once more when payload lags) to avoid DOM reuse flashes.
	const currentContentKey = usePopupContentKey(
		() => activeTriggerId,
		() => payload,
	);

	let capturedNode: HTMLElement | null = null;
	let previousContentNode = $state.raw<HTMLElement | null>(null);

	let newTriggerOffset = $state.raw<Offset | null>(null);

	const currentContainerRef: { current: HTMLDivElement | null } = { current: null };
	let previousContainer = $state.raw<HTMLDivElement | null>(null);

	const onAnimationsFinished = useAnimationsFinished(currentContainerRef, true);
	const cleanupFrame = useAnimationFrame();
	let cleanupController: AbortController | null = null;

	let previousContentDimensions = $state.raw<Dimensions | null>(null);

	let showStartingStyleAttribute = $state(false);

	useIsoLayoutEffect(
		() => {
			store.set('adaptiveOrigin', adaptiveOrigin);
			return () => {
				store.set('adaptiveOrigin', undefined);
			};
		},
		() => [],
	);

	function handleMeasureLayout() {
		currentContainerRef.current?.style.setProperty('animation', 'none');
		currentContainerRef.current?.style.setProperty('transition', 'none');

		previousContainer?.style.setProperty('display', 'none');
	}

	function handleMeasureLayoutComplete(previousDimensions: Dimensions | null) {
		currentContainerRef.current?.style.removeProperty('animation');
		currentContainerRef.current?.style.removeProperty('transition');

		previousContainer?.style.removeProperty('display');

		if (previousDimensions) {
			previousContentDimensions = previousDimensions;
		}
	}

	function armViewportCleanup() {
		cleanupController?.abort();
		const controller = new AbortController();
		cleanupController = controller;
		onAnimationsFinished(() => {
			previousContentNode = null;
			previousContentDimensions = null;
			capturedNode = null;
		}, controller.signal);
	}

	let lastHandledTrigger: Element | null = null;

	// Capture a clone of the current content DOM subtree before the content changes.
	// We can't keep previous Svelte content as it may be stateful; DOM clones give visual continuity.
	$effect.pre(() => {
		void activeTrigger;
		void activeTriggerId;
		void payload;
		void open;
		untrack(() => {
			const source = currentContainerRef.current;
			if (!source || !source.isConnected) {
				return;
			}

			const wrapper = ownerDocument(source).createElement('div');
			for (const child of Array.from(source.childNodes)) {
				wrapper.appendChild(child.cloneNode(true));
			}

			capturedNode = wrapper;
		});
	});

	useIsoLayoutEffect(
		() => {
			if (!open || !mounted) {
				lastHandledTrigger = null;
			}
		},
		() => [open, mounted],
	);

	useIsoLayoutEffect(
		() => {
			// When a trigger changes, keep the captured content so both new and old content render.
			// `previousActiveTrigger` keeps the last open trigger while closed, so a trigger that
			// remounts while the popup is closed must not start a transition.
			const previous = previousActiveTrigger();
			if (
				open &&
				activeTrigger &&
				previous &&
				activeTrigger !== previous &&
				lastHandledTrigger !== activeTrigger &&
				capturedNode
			) {
				previousContentNode = capturedNode;
				showStartingStyleAttribute = true;

				// The relative position between the previous and new trigger, for animations.
				newTriggerOffset = calculateRelativePosition(previous, activeTrigger);

				lastHandledTrigger = activeTrigger;
			}
		},
		() => [open, activeTrigger, previousActiveTrigger()],
	);

	// Arm cleanup after a trigger change, and re-arm it if the current container remounts
	// mid-transition when a lagging payload bumps `currentContentKey`.
	useIsoLayoutEffect(
		() => {
			if (previousContentNode == null) {
				return;
			}

			// Abort the stale watcher synchronously.
			cleanupController?.abort();

			showStartingStyleAttribute = true;

			cleanupFrame.request(() => {
				flushSync(() => {
					showStartingStyleAttribute = false;
				});
				armViewportCleanup();
			});
		},
		() => [currentContentKey(), previousContentNode],
	);

	// When previousContentNode is present, imperatively populate the previous container with the cloned children.
	useIsoLayoutEffect(
		() => {
			const container = previousContainer;
			if (!container || !previousContentNode) {
				return;
			}

			container.replaceChildren(...Array.from(previousContentNode.childNodes));
		},
		() => [previousContentNode, previousContainer],
	);

	usePopupAutoResize(() => ({
		popupElement,
		positionerElement,
		mounted,
		content: payload,
		onMeasureLayout: handleMeasureLayout,
		onMeasureLayoutComplete: handleMeasureLayoutComplete,
		side: parameters.side,
		direction: direction(),
	}));

	const state: PopupViewportState = $derived({
		activationDirection: getActivationDirection(newTriggerOffset),
		transitioning: previousContentNode != null,
	});

	return {
		get state() {
			return state;
		},
		get transitioning() {
			return previousContentNode != null;
		},
		get currentContentKey() {
			return currentContentKey();
		},
		get previousContentDimensions() {
			return previousContentDimensions;
		},
		get showStartingStyleAttribute() {
			return showStartingStyleAttribute;
		},
		currentContainerRef(node) {
			currentContainerRef.current = node;
		},
		previousContainerRef(node) {
			previousContainer = node;
		},
	};
}

export type Offset = {
	horizontal: number;
	vertical: number;
};

/**
 * Returns a string describing the provided offset.
 * It describes both the horizontal and vertical offset, separated by a space.
 */
export function getActivationDirection(offset: Offset | null): string | undefined {
	if (!offset) {
		return undefined;
	}

	return `${getValueWithTolerance(offset.horizontal, 5, 'right', 'left')} ${getValueWithTolerance(offset.vertical, 5, 'down', 'up')}`;
}

/**
 * Returns a label describing the value (positive/negative) treating values
 * within tolerance as zero.
 */
function getValueWithTolerance(
	value: number,
	tolerance: number,
	positiveLabel: string,
	negativeLabel: string,
) {
	if (value > tolerance) {
		return positiveLabel;
	}

	if (value < -tolerance) {
		return negativeLabel;
	}

	return '';
}

/**
 * Calculates the relative position between centers of two elements.
 */
export function calculateRelativePosition(from: Element, to: Element): Offset {
	const fromRect = from.getBoundingClientRect();
	const toRect = to.getBoundingClientRect();

	const fromCenter = {
		x: fromRect.left + fromRect.width / 2,
		y: fromRect.top + fromRect.height / 2,
	};
	const toCenter = {
		x: toRect.left + toRect.width / 2,
		y: toRect.top + toRect.height / 2,
	};

	return {
		horizontal: toCenter.x - fromCenter.x,
		vertical: toCenter.y - fromCenter.y,
	};
}

/** Svelte port of packages/utils/src/usePreviousValue.ts: the value before the latest change. */
function usePreviousValue<T>(getValue: () => T): () => T | null {
	let record: { current: T; previous: T | null } = {
		current: untrack(getValue),
		previous: null,
	};
	const previous = $derived.by(() => {
		const value = getValue();
		if (!Object.is(value, record.current)) {
			record = { current: value, previous: record.current };
		}
		return record.previous;
	});
	return () => previous;
}

/**
 * Returns a key that forces remounting content when triggers change or a payload is updated.
 */
function usePopupContentKey(
	getActiveTriggerId: () => string | null,
	getPayload: () => unknown,
): () => string {
	let contentKey = $state(0);
	let previousActiveTriggerId = untrack(getActiveTriggerId);
	let previousPayload = untrack(getPayload);
	let pendingPayloadUpdate = false;

	useIsoLayoutEffect(
		() => {
			const activeTriggerId = getActiveTriggerId();
			const payload = getPayload();
			// Compare against the last committed values to decide whether we need a new DOM subtree.
			const triggerIdChanged = activeTriggerId !== previousActiveTriggerId;
			const payloadChanged = payload !== previousPayload;

			if (triggerIdChanged) {
				// Remount immediately on trigger change; remember if payload hasn't caught up yet.
				contentKey += 1;
				pendingPayloadUpdate = !payloadChanged;
			} else if (pendingPayloadUpdate && payloadChanged) {
				// Payload arrived a render later, so remount once more to avoid reusing the old <img>.
				contentKey += 1;
				pendingPayloadUpdate = false;
			}

			// Persist current values for the next render's comparison.
			previousActiveTriggerId = activeTriggerId;
			previousPayload = payload;
		},
		() => [getActiveTriggerId(), getPayload()],
	);

	return () => `${getActiveTriggerId() ?? 'current'}-${contentKey}`;
}
