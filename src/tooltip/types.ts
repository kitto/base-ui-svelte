// Public types for Tooltip, following Base UI 1.9's `Tooltip.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { TooltipHandle } from '../base/react/tooltip/store/TooltipHandle.js';

export type { TooltipHandle };

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export type TooltipInstantType = 'delay' | 'dismiss' | 'focus' | undefined;

export interface TooltipProviderState {}

export interface TooltipProviderProps {
	children?: Snippet | undefined;
	/**
	 * How long to wait before opening a tooltip. Specified in milliseconds.
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing a tooltip. Specified in milliseconds.
	 */
	closeDelay?: number | undefined;
	/**
	 * Another tooltip will open instantly if the previous tooltip
	 * is closed within this timeout. Specified in milliseconds.
	 * @default 400
	 */
	timeout?: number | undefined;
}

export interface TooltipRootState {}

export type TooltipRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.disabled
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type TooltipRootChangeEventDetails =
	BaseUIChangeEventDetails<TooltipRootChangeEventReason> & {
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	};

export interface TooltipRootActions {
	unmount: () => void;
	close: () => void;
}

export interface TooltipRootProps<Payload = unknown> {
	/**
	 * Whether the tooltip is initially open.
	 *
	 * To render a controlled tooltip, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Whether the tooltip is currently open.
	 */
	open?: boolean | undefined;
	/**
	 * Event handler called when the tooltip is opened or closed.
	 */
	onOpenChange?: ((open: boolean, eventDetails: TooltipRootChangeEventDetails) => void) | undefined;
	/**
	 * Event handler called after any animations complete when the tooltip is opened or closed.
	 */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Whether the tooltip contents can be hovered without closing the tooltip.
	 * @default false
	 */
	disableHoverablePopup?: boolean | undefined;
	/**
	 * Determines which axis the tooltip should track the cursor on.
	 * @default 'none'
	 */
	trackCursorAxis?: 'none' | 'x' | 'y' | 'both' | undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the tooltip after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the tooltip completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the tooltip imperatively when called.
	 */
	actionsRef?: { current: TooltipRootActions | null } | undefined;
	/**
	 * Whether the tooltip is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * A handle to associate the tooltip with a trigger.
	 * If specified, allows external triggers to control the tooltip's open state.
	 * Can be created with the Tooltip.createHandle() method.
	 */
	handle?: TooltipHandle<Payload> | undefined;
	/**
	 * The content of the tooltip.
	 * Receives the `payload` of the active trigger.
	 */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
	/**
	 * ID of the trigger that the tooltip is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled tooltip.
	 * There's no need to specify this prop when the tooltip is uncontrolled (that is, when the `open` prop is not set).
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the tooltip is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open tooltip.
	 */
	defaultTriggerId?: string | null | undefined;
}

export interface TooltipTriggerState {
	/**
	 * Whether the tooltip is currently open and was opened by this trigger.
	 */
	open: boolean;
}

export interface TooltipTriggerProps<Payload = unknown>
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled' | 'id'>,
		BaseUIComponentProps<TooltipTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/** @ignore */
	id?: string | undefined;
	/**
	 * A handle to associate the trigger with a tooltip.
	 */
	handle?: TooltipHandle<Payload> | undefined;
	/**
	 * A payload to pass to the tooltip when it is opened.
	 */
	payload?: Payload | undefined;
	/**
	 * How long to wait before opening the tooltip on hover. Specified in milliseconds.
	 * @default 600
	 */
	delay?: number | undefined;
	/**
	 * Whether the tooltip should close when this trigger is clicked.
	 * @default true
	 */
	closeOnClick?: boolean | undefined;
	/**
	 * How long to wait before closing the tooltip. Specified in milliseconds.
	 * @default 0
	 */
	closeDelay?: number | undefined;
	/**
	 * If `true`, the tooltip will not open when interacting with this trigger.
	 * Note that this doesn't apply the `disabled` attribute to the trigger element.
	 * If you want to disable the trigger element itself, you can pass the `disabled` prop to the trigger element via the `render` prop.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface TooltipPortalState {}

export interface TooltipPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<TooltipPortalState, HTMLDivElement> {
	/**
	 * Whether to keep the portal mounted in the DOM while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/**
	 * A parent element to render the portal element into.
	 */
	container?:
		| HTMLElement
		| ShadowRoot
		| { current: HTMLElement | ShadowRoot | null }
		| null
		| undefined;
	children?: Snippet | undefined;
}

export interface TooltipPositionerState {
	/**
	 * Whether the tooltip is currently open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side;
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the anchor element is hidden.
	 */
	anchorHidden: boolean;
	/**
	 * Whether CSS transitions should be disabled.
	 */
	instant: string | undefined;
}

export interface TooltipPositionerProps
	extends
		Omit<UseAnchorPositioningSharedParameters, 'side'>,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<TooltipPositionerState, HTMLDivElement> {
	/**
	 * Which side of the anchor element to align the popup against.
	 * May automatically change to avoid collisions.
	 * @default 'top'
	 */
	side?: Side | undefined;
	children?: Snippet | undefined;
}

export interface TooltipPopupState {
	/**
	 * Whether the tooltip is currently open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side;
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether transitions should be skipped.
	 */
	instant: TooltipInstantType;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface TooltipPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<TooltipPopupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface TooltipArrowState {
	/**
	 * Whether the tooltip is currently open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side;
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the arrow cannot be centered on the anchor.
	 */
	uncentered: boolean;
	/**
	 * Whether transitions should be skipped.
	 */
	instant: TooltipInstantType;
}

export interface TooltipArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<TooltipArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface TooltipViewportState {
	/**
	 * The activation direction of the transitioned content.
	 */
	activationDirection: string | undefined;
	/**
	 * Whether the viewport is currently transitioning between contents.
	 */
	transitioning: boolean;
	/**
	 * Present if animations should be instant.
	 */
	instant: TooltipInstantType;
}

export interface TooltipViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<TooltipViewportState, HTMLDivElement> {
	/**
	 * The content to render inside the transition container.
	 */
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte: the type of the root context. */
export type TooltipContext =
	import('../base/react/tooltip/root/TooltipRootContext.svelte.js').TooltipRootContext;
