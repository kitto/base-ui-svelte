// Public types for Popover, following Base UI 1.9's `Popover.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { InteractionType } from '../base/utils/useEnhancedClickHandler.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { PopoverHandle } from '../base/react/popover/store/PopoverHandle.js';

export type { PopoverHandle };

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export interface NativeButtonProps {
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `false` if the rendered element is not a button (for example, `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

/** A focus target: a boolean, an element ref, or a function of the interaction type. */
export type PopoverFocusTarget =
	| boolean
	| { current: HTMLElement | null }
	| ((interactionType: InteractionType) => void | boolean | HTMLElement | null)
	| undefined;

/** Kept from base-ui-svelte: the `modal` prop's type. */
export type PopoverModal = boolean | 'trap-focus';

export type PopoverInstantType = 'dismiss' | 'click' | 'focus' | 'trigger-change' | undefined;

export interface PopoverRootState {}

export type PopoverRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.closePress
	| typeof REASONS.focusOut
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type PopoverRootChangeEventDetails =
	BaseUIChangeEventDetails<PopoverRootChangeEventReason> & {
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	};

export interface PopoverRootActions {
	unmount: () => void;
	close: () => void;
}

export interface PopoverRootProps<Payload = unknown> {
	/**
	 * Whether the popover is initially open.
	 *
	 * To render a controlled popover, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Whether the popover is currently open.
	 */
	open?: boolean | undefined;
	/**
	 * Event handler called when the popover is opened or closed.
	 */
	onOpenChange?: ((open: boolean, eventDetails: PopoverRootChangeEventDetails) => void) | undefined;
	/**
	 * Event handler called after any animations complete when the popover is opened or closed.
	 */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the popover after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the popover completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the popover imperatively when called.
	 */
	actionsRef?: { current: PopoverRootActions | null } | undefined;
	/**
	 * Determines if the popover enters a modal state when open.
	 * - `true`: user interaction is limited to the popover: document page scroll is locked, and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 * - `'trap-focus'`: focus is trapped inside the popover, but document page scroll is not locked and pointer interactions outside of it remain enabled.
	 *
	 * When `modal` is `true`, focus trapping is enabled only if `<Popover.Close>` is rendered
	 * inside `<Popover.Popup>`.
	 * @default false
	 */
	modal?: boolean | 'trap-focus' | undefined;
	/**
	 * ID of the trigger that the popover is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled popover.
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the popover is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open popover.
	 */
	defaultTriggerId?: string | null | undefined;
	/**
	 * A handle to associate the popover with a trigger.
	 * If specified, allows external triggers to control the popover's open state.
	 */
	handle?: PopoverHandle<Payload> | undefined;
	/**
	 * The content of the popover.
	 * Receives the `payload` of the active trigger.
	 */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
}

export interface PopoverTriggerState {
	/**
	 * Whether the trigger is currently disabled.
	 */
	disabled: boolean;
	/**
	 * Whether the popover is currently open and was opened by this trigger.
	 */
	open: boolean;
}

export interface PopoverTriggerProps<Payload = unknown>
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled' | 'id'>,
		NativeButtonProps,
		BaseUIComponentProps<PopoverTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/**
	 * A handle to associate the trigger with a popover.
	 */
	handle?: PopoverHandle<Payload> | undefined;
	/**
	 * A payload to pass to the popover when it is opened.
	 */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element,
	 * it is also used to specify the active trigger for the popover in controlled mode (with the PopoverRoot `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * Whether the popover should also open when the trigger is hovered.
	 * @default false
	 */
	openOnHover?: boolean | undefined;
	/**
	 * How long to wait before the popover may be opened on hover. Specified in milliseconds.
	 *
	 * Requires the `openOnHover` prop.
	 * @default 300
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the popover that was opened on hover.
	 * Specified in milliseconds.
	 *
	 * Requires the `openOnHover` prop.
	 * @default 0
	 */
	closeDelay?: number | undefined;
}

export interface PopoverPortalState {}

export interface PopoverPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PopoverPortalState, HTMLDivElement> {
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

export interface PopoverPositionerState {
	/**
	 * Whether the popover is currently open.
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

export interface PopoverPositionerProps
	extends
		UseAnchorPositioningSharedParameters,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PopoverPositionerState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface PopoverPopupState {
	/**
	 * Whether the popover is currently open.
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
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
	/**
	 * Whether transitions should be skipped.
	 */
	instant: PopoverInstantType;
}

export interface PopoverPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PopoverPopupState, HTMLDivElement> {
	/**
	 * Determines the element to focus when the popover is opened.
	 * By default, focus moves to the first tabbable element inside the popup, except when the popover
	 * is opened by touch — then the popup itself is focused to avoid opening the virtual keyboard.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the default behavior, or `false`/`undefined` to do nothing.
	 */
	initialFocus?: PopoverFocusTarget;
	/**
	 * Determines the element to focus when the popover is closed.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, `null` to fall back to the default behavior, or `false`/`undefined` to do nothing.
	 */
	finalFocus?: PopoverFocusTarget;
	children?: Snippet | undefined;
}

export interface PopoverArrowState {
	/**
	 * Whether the popover is currently open.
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
}

export interface PopoverArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PopoverArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface PopoverBackdropState {
	/**
	 * Whether the popover is currently open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface PopoverBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PopoverBackdropState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface PopoverTitleState {}

export interface PopoverTitleProps
	extends
		ElementAttributes<HTMLHeadingElement>,
		BaseUIComponentProps<PopoverTitleState, HTMLHeadingElement> {
	children?: Snippet | undefined;
}

export interface PopoverDescriptionState {}

export interface PopoverDescriptionProps
	extends
		ElementAttributes<HTMLParagraphElement>,
		BaseUIComponentProps<PopoverDescriptionState, HTMLParagraphElement> {
	children?: Snippet | undefined;
}

export interface PopoverCloseState {}

export interface PopoverCloseProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<PopoverCloseState, HTMLElement> {
	/** Whether the button should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface PopoverViewportState {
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
	instant: PopoverInstantType;
}

export interface PopoverViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PopoverViewportState, HTMLDivElement> {
	/**
	 * The content to render inside the transition container.
	 */
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte: the type of the root context. */
export type PopoverContext =
	import('../base/react/popover/root/PopoverRootContext.svelte.js').PopoverRootContext;
