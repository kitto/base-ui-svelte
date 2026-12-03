// Ported from mui/base-ui packages/react/src/floating-ui-react/types.ts @ v1.9.0
import type {
	UseFloatingOptions as UsePositionOptions,
	UseFloatingReturn as UsePositionFloatingReturn,
	VirtualElement,
} from '../../shims/floating-ui-react-dom.js';
import type * as React from '../../shims/react.js';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';

import type { FloatingTreeStore } from './components/FloatingTreeStore.js';
import type { FloatingRootStore } from './components/FloatingRootStore.js';

// PORT: `export * from '.'` dropped; import hooks from their own modules.
// PORT(pending): export type { FloatingDelayGroupProps } from './components/FloatingDelayGroup.js';
// PORT(pending): export type { FloatingFocusManagerProps } from './components/FloatingFocusManager.js';
// PORT(pending): export type { UseFloatingPortalNodeProps } from './components/FloatingPortal.js';
// PORT(pending): export type { UseClientPointProps } from './hooks/useClientPoint.js';
// PORT(pending): export type { UseDismissProps } from './hooks/useDismiss.js';
// PORT(pending): export type { UseFocusProps } from './hooks/useFocus.js';
export type { HandleCloseContext, HandleClose } from './hooks/useHoverShared.js';
// PORT(pending): export type { UseHoverFloatingInteractionProps } from './hooks/useHoverFloatingInteraction.js';
// PORT(pending): export type { UseHoverReferenceInteractionProps } from './hooks/useHoverReferenceInteraction.js';
// PORT(pending): export type { UseListNavigationProps } from './hooks/useListNavigation.js';
// PORT(pending): export type { UseTypeaheadProps } from './hooks/useTypeahead.js';
export type { UseFloatingRootContextOptions } from './hooks/useFloatingRootContext.svelte.js';
export type { SafePolygonOptions } from './safePolygon.js';
// PORT(pending): export type { FloatingTreeProps, FloatingNodeProps } from './components/FloatingTree.js';
export type {
	AlignedPlacement,
	Alignment,
	ArrowOptions,
	AutoPlacementOptions,
	AutoUpdateOptions,
	Axis,
	Boundary,
	ClientRectObject,
	ComputePositionConfig,
	ComputePositionReturn,
	Coords,
	DetectOverflowOptions,
	Dimensions,
	ElementContext,
	ElementRects,
	Elements,
	FlipOptions,
	FloatingElement,
	HideOptions,
	InlineOptions,
	Length,
	Middleware,
	MiddlewareArguments,
	MiddlewareData,
	MiddlewareReturn,
	MiddlewareState,
	NodeScroll,
	OffsetOptions,
	Padding,
	Placement,
	Platform,
	Rect,
	ReferenceElement,
	RootBoundary,
	ShiftOptions,
	Side,
	SideObject,
	SizeOptions,
	Strategy,
	VirtualElement,
} from '../../shims/floating-ui-react-dom.js';
export {
	arrow,
	autoPlacement,
	autoUpdate,
	computePosition,
	detectOverflow,
	flip,
	getOverflowAncestors,
	hide,
	inline,
	limitShift,
	offset,
	platform,
	shift,
	size,
} from '../../shims/floating-ui-react-dom.js';

type Prettify<T> = {
	[K in keyof T]: T[K];
} & {};

// Svelte port: `| undefined` on each key keeps upstream's meaning under `exactOptionalPropertyTypes`.
export type Delay = number | { open?: number | undefined; close?: number | undefined };

export type NarrowedElement<T> = T extends Element ? T : Element;

export interface ExtendedRefs {
	reference: React.RefObject<ReferenceType | null>;
	floating: React.RefObject<HTMLElement | null>;
	domReference: React.RefObject<NarrowedElement<ReferenceType> | null>;
	setReference(node: ReferenceType | null): void;
	setFloating(node: HTMLElement | null): void;
	setPositionReference(node: ReferenceType | null): void;
}

export interface ExtendedElements {
	reference: ReferenceType | null;
	floating: HTMLElement | null;
	domReference: NarrowedElement<ReferenceType> | null;
}

export interface FloatingEvents {
	emit<T extends string>(event: T, data?: any): void;
	on(event: string, handler: (data: any) => void): void;
	off(event: string, handler: (data: any) => void): void;
}

export interface ContextData {
	openEvent?: Event | undefined;
	floatingContext?: FloatingContext | undefined;
	[key: string]: any;
}

export type FloatingRootContext = FloatingRootStore;

export type FloatingContext = Omit<
	UsePositionFloatingReturn<ReferenceType>,
	'refs' | 'elements'
> & {
	open: boolean;
	onOpenChange(open: boolean, eventDetails: BaseUIChangeEventDetails<string>): void;
	events: FloatingEvents;
	dataRef: React.RefObject<ContextData>;
	nodeId: string | undefined;
	floatingId: string | undefined;
	refs: ExtendedRefs;
	elements: ExtendedElements;
	rootStore: FloatingRootContext;
};

export interface FloatingNodeType {
	id: string | undefined;
	parentId: string | null;
	context?: FloatingContext | undefined;
}

export type FloatingTreeType = FloatingTreeStore;

export interface ElementProps {
	reference?: React.HTMLProps<Element> | undefined;
	floating?: React.HTMLProps<HTMLElement> | undefined;
	item?: React.HTMLProps<HTMLElement> | undefined;
	trigger?: React.HTMLProps<Element> | undefined;
}

export type ReferenceType = Element | VirtualElement;

export type UseFloatingData = Prettify<UseFloatingReturn>;

export type UseFloatingReturn = Prettify<
	UsePositionFloatingReturn & {
		/**
		 * `FloatingContext`
		 */
		context: Prettify<FloatingContext>;
		/**
		 * Object containing the reference and floating refs and reactive setters.
		 */
		refs: ExtendedRefs;
		elements: ExtendedElements;
	}
>;

export interface UseFloatingOptions extends Omit<UsePositionOptions, 'elements'> {
	rootContext?: FloatingRootContext | undefined;
	/**
	 * Object of external elements as an alternative to the `refs` object setters.
	 */
	elements?:
		| {
				/**
				 * Externally passed reference element. Store in state.
				 */
				reference?: ReferenceType | null | undefined;
				/**
				 * Externally passed floating element. Store in state.
				 */
				floating?: HTMLElement | null | undefined;
		  }
		| undefined;
	/**
	 * An event callback that is invoked when the floating element is opened or
	 * closed.
	 */
	onOpenChange?(open: boolean, eventDetails: BaseUIChangeEventDetails<string>): void;
	/**
	 * Unique node id when using `FloatingTree`.
	 */
	nodeId?: string | undefined;
	/**
	 * External FloatingTree to use when the one provided by context can't be used.
	 */
	externalTree?: FloatingTreeStore | undefined;
}
