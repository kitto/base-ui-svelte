// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useHoverInteractionSharedState.ts @ v1.9.0
import { useOnMount } from '../../../utils/useOnMount.js';
import { useRefWithInit } from '../../../utils/useRefWithInit.js';
import { Timeout } from '../../../utils/useTimeout.js';

import type { ContextData, FloatingRootContext, SafePolygonOptions } from '../types.js';
import { isInteractiveElement } from '../utils.js';

export { isInteractiveElement };

export class HoverInteraction {
	pointerType: string | undefined = undefined;
	interactedInside: boolean = false;
	handler: ((event: MouseEvent) => void) | undefined = undefined;
	blockMouseMove: boolean = true;
	performedPointerEventsMutation: boolean = false;
	pointerEventsScopeElement: HTMLElement | SVGSVGElement | null = null;
	pointerEventsReferenceElement: HTMLElement | SVGSVGElement | null = null;
	pointerEventsFloatingElement: HTMLElement | null = null;
	restTimeoutPending: boolean = false;
	openChangeTimeout: Timeout = new Timeout();
	restTimeout: Timeout = new Timeout();
	handleCloseOptions: SafePolygonOptions | undefined = undefined;

	static create(): HoverInteraction {
		return new HoverInteraction();
	}

	dispose = () => {
		this.openChangeTimeout.clear();
		this.restTimeout.clear();
	};

	disposeEffect = () => {
		return this.dispose;
	};
}

type PointerEventsMutationState = Pick<
	HoverInteraction,
	| 'performedPointerEventsMutation'
	| 'pointerEventsScopeElement'
	| 'pointerEventsReferenceElement'
	| 'pointerEventsFloatingElement'
>;

const pointerEventsMutationOwnerByScopeElement = new WeakMap<
	HTMLElement | SVGSVGElement,
	PointerEventsMutationState
>();

export function clearSafePolygonPointerEventsMutation(instance: PointerEventsMutationState) {
	if (!instance.performedPointerEventsMutation) {
		return;
	}

	const scopeElement = instance.pointerEventsScopeElement;

	if (scopeElement && pointerEventsMutationOwnerByScopeElement.get(scopeElement) === instance) {
		instance.pointerEventsScopeElement?.style.removeProperty('pointer-events');
		instance.pointerEventsReferenceElement?.style.removeProperty('pointer-events');
		instance.pointerEventsFloatingElement?.style.removeProperty('pointer-events');
		pointerEventsMutationOwnerByScopeElement.delete(scopeElement);
	}

	instance.performedPointerEventsMutation = false;
	instance.pointerEventsScopeElement = null;
	instance.pointerEventsReferenceElement = null;
	instance.pointerEventsFloatingElement = null;
}

export function applySafePolygonPointerEventsMutation(
	instance: PointerEventsMutationState,
	options: {
		scopeElement: HTMLElement | SVGSVGElement;
		referenceElement: HTMLElement | SVGSVGElement;
		floatingElement: HTMLElement;
	},
) {
	const { scopeElement, referenceElement, floatingElement } = options;

	const existingOwner = pointerEventsMutationOwnerByScopeElement.get(scopeElement);
	if (existingOwner && existingOwner !== instance) {
		clearSafePolygonPointerEventsMutation(existingOwner);
	}

	clearSafePolygonPointerEventsMutation(instance);
	instance.performedPointerEventsMutation = true;
	instance.pointerEventsScopeElement = scopeElement;
	instance.pointerEventsReferenceElement = referenceElement;
	instance.pointerEventsFloatingElement = floatingElement;
	pointerEventsMutationOwnerByScopeElement.set(scopeElement, instance);

	scopeElement.style.pointerEvents = 'none';
	referenceElement.style.pointerEvents = 'auto';
	floatingElement.style.pointerEvents = 'auto';
}

type HoverContextData = ContextData & {
	hoverInteractionState?: HoverInteraction | undefined;
};

/**
 * Svelte port: the per-render part of `useHoverInteractionSharedState`, for a hook whose store can
 * change after init. Returns the store's shared state, seeding it with `instance` when missing, as
 * Base UI does when a trigger re-renders with a new `floatingRootContext`.
 */
export function resolveHoverInteractionSharedState(
	store: FloatingRootContext,
	instance: HoverInteraction,
): HoverInteraction {
	const data = store.context.dataRef.current as HoverContextData;
	if (!data.hoverInteractionState) {
		data.hoverInteractionState = instance;
	}
	return data.hoverInteractionState;
}

export function useHoverInteractionSharedState(store: FloatingRootContext): HoverInteraction {
	const data = store.context.dataRef.current as HoverContextData;
	const instance = useRefWithInit(
		() => data.hoverInteractionState ?? HoverInteraction.create(),
	).current;

	if (!data.hoverInteractionState) {
		data.hoverInteractionState = instance;
	}

	useOnMount(data.hoverInteractionState.disposeEffect);

	return data.hoverInteractionState;
}
