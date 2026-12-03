// Svelte port of packages/react/src/navigation-menu/root/NavigationMenuRootContext.ts @ v1.9.0
// Svelte: the context object exposes changing values through getters; setters are functions.
import { getContext, setContext } from 'svelte';
import type { FloatingRootContext } from '../../floating-ui-react/types.js';
import type { TransitionStatus } from '../../internals/useTransitionStatus.svelte.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../../internals/reasons.js';

export type NavigationMenuPopupAutoSizeResetState = {
	abortController: AbortController | null;
	owner: any;
};

export type NavigationMenuRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.triggerHover
	| typeof REASONS.outsidePress
	| typeof REASONS.listNavigation
	| typeof REASONS.focusOut
	| typeof REASONS.escapeKey
	| typeof REASONS.linkPress
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type NavigationMenuRootChangeEventDetails =
	BaseUIChangeEventDetails<NavigationMenuRootChangeEventReason> & {
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	};

export type NavigationMenuActivationDirection = 'left' | 'right' | 'up' | 'down' | null;

type Ref<T> = { current: T };

export interface NavigationMenuRootContext<Value = any> {
	readonly open: boolean;
	readonly value: Value | null;
	setValue: (
		value: Value | null,
		eventDetails: Omit<NavigationMenuRootChangeEventDetails, 'preventUnmountOnClose'>,
	) => void;
	readonly transitionStatus: TransitionStatus;
	readonly mounted: boolean;
	readonly popupElement: HTMLElement | null;
	setPopupElement: (element: HTMLElement | null) => void;
	readonly positionerElement: HTMLElement | null;
	setPositionerElement: (element: HTMLElement | null) => void;
	readonly viewportElement: HTMLElement | null;
	setViewportElement: (element: HTMLElement | null) => void;
	readonly viewportTargetElement: HTMLElement | null;
	setViewportTargetElement: (element: HTMLElement | null) => void;
	readonly activationDirection: NavigationMenuActivationDirection;
	setActivationDirection: (direction: NavigationMenuActivationDirection) => void;
	readonly floatingRootContext: FloatingRootContext | undefined;
	setFloatingRootContext: (context: FloatingRootContext | undefined) => void;
	currentContentRef: Ref<HTMLDivElement | null>;
	readonly nested: boolean;
	rootRef: Ref<HTMLElement | null>;
	beforeInsideRef: Ref<HTMLSpanElement | null>;
	afterInsideRef: Ref<HTMLSpanElement | null>;
	beforeOutsideRef: Ref<HTMLSpanElement | null>;
	afterOutsideRef: Ref<HTMLSpanElement | null>;
	prevTriggerElementRef: Ref<Element | null | undefined>;
	popupAutoSizeResetRef: Ref<NavigationMenuPopupAutoSizeResetState>;
	readonly delay: number;
	readonly closeDelay: number;
	readonly orientation: 'horizontal' | 'vertical';
	readonly viewportInert: boolean;
	setViewportInert: (inert: boolean) => void;
}

const NavigationMenuRootContextKey = Symbol('NavigationMenuRootContext');
const NavigationMenuTreeContextKey = Symbol('NavigationMenuTreeContext');

export function setNavigationMenuRootContext(value: NavigationMenuRootContext) {
	setContext(NavigationMenuRootContextKey, value);
}

export function useNavigationMenuRootContext<Value = any>(
	optional?: false,
): NavigationMenuRootContext<Value>;
export function useNavigationMenuRootContext<Value = any>(
	optional: true,
): NavigationMenuRootContext<Value> | undefined;
export function useNavigationMenuRootContext(optional?: boolean) {
	const context = getContext<NavigationMenuRootContext | undefined>(NavigationMenuRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: NavigationMenuRootContext is missing. Navigation Menu parts must be placed within <NavigationMenu.Root>.',
		);
	}
	return context;
}

/** Svelte: a getter, since the node id is registered by a child of the root. */
export function setNavigationMenuTreeContext(getNodeId: () => string | undefined) {
	setContext(NavigationMenuTreeContextKey, getNodeId);
}

export function useNavigationMenuTreeContext(): () => string | undefined {
	return (
		getContext<(() => string | undefined) | undefined>(NavigationMenuTreeContextKey) ??
		(() => undefined)
	);
}
