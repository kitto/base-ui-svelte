// Public types for PreviewCard, following Base UI 1.9's `PreviewCard.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { PreviewCardHandle } from '../base/react/preview-card/store/PreviewCardHandle.js';

export type { PreviewCardHandle };

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export type PreviewCardInstantType = 'dismiss' | 'focus' | undefined;

export interface PreviewCardRootState {}

export type PreviewCardRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type PreviewCardRootChangeEventDetails =
	BaseUIChangeEventDetails<PreviewCardRootChangeEventReason> & {
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	};

export interface PreviewCardRootActions {
	unmount: () => void;
	close: () => void;
}

export interface PreviewCardRootProps<Payload = unknown> {
	/**
	 * Whether the preview card is initially open.
	 *
	 * To render a controlled preview card, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Whether the preview card is currently open.
	 */
	open?: boolean | undefined;
	/**
	 * Event handler called when the preview card is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: PreviewCardRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Event handler called after any animations complete when the preview card is opened or closed.
	 */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the preview card after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the preview card completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the preview card imperatively when called.
	 */
	actionsRef?: { current: PreviewCardRootActions | null } | undefined;
	/**
	 * A handle to associate the preview card with a trigger.
	 * If specified, allows external triggers to control the preview card's open state.
	 * Can be created with the PreviewCard.createHandle() method.
	 */
	handle?: PreviewCardHandle<Payload> | undefined;
	/**
	 * The content of the preview card.
	 * Receives the `payload` of the active trigger.
	 */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
	/**
	 * ID of the trigger that the preview card is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled preview card.
	 * There's no need to specify this prop when the preview card is uncontrolled (that is, when the `open` prop is not set).
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the preview card is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open preview card.
	 */
	defaultTriggerId?: string | null | undefined;
}

export interface PreviewCardTriggerState {
	/**
	 * Whether the preview card is currently open and was opened by this trigger.
	 */
	open: boolean;
}

export interface PreviewCardTriggerProps<Payload = unknown>
	extends
		Omit<HTMLAnchorAttributes, 'class' | 'style' | 'children' | 'id'>,
		BaseUIComponentProps<PreviewCardTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/** @ignore */
	id?: string | undefined;
	/**
	 * A handle to associate the trigger with a preview card.
	 */
	handle?: PreviewCardHandle<Payload> | undefined;
	/**
	 * A payload to pass to the preview card when it is opened.
	 */
	payload?: Payload | undefined;
	/**
	 * How long to wait before the preview card opens. Specified in milliseconds.
	 * @default 600
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the preview card. Specified in milliseconds.
	 * @default 300
	 */
	closeDelay?: number | undefined;
}

export interface PreviewCardPortalState {}

export interface PreviewCardPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PreviewCardPortalState, HTMLDivElement> {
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

export interface PreviewCardBackdropState {
	/**
	 * Whether the preview card is currently open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface PreviewCardBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PreviewCardBackdropState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface PreviewCardPositionerState {
	/**
	 * Whether the preview card is currently open.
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
	 * Whether transitions should be skipped.
	 */
	instant: PreviewCardInstantType;
}

export interface PreviewCardPositionerProps
	extends
		Omit<UseAnchorPositioningSharedParameters, 'side'>,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PreviewCardPositionerState, HTMLDivElement> {
	/**
	 * Which side of the anchor element to align the popup against.
	 * May automatically change to avoid collisions.
	 * @default 'bottom'
	 */
	side?: Side | undefined;
	children?: Snippet | undefined;
}

export interface PreviewCardPopupState {
	/**
	 * Whether the preview card is currently open.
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
	instant: PreviewCardInstantType;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface PreviewCardPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PreviewCardPopupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface PreviewCardArrowState {
	/**
	 * Whether the preview card is currently open.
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

export interface PreviewCardArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PreviewCardArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface PreviewCardViewportState {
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
	instant: PreviewCardInstantType;
}

export interface PreviewCardViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<PreviewCardViewportState, HTMLDivElement> {
	/**
	 * The content to render inside the transition container.
	 */
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte: the type of the root context. */
export type PreviewCardContext =
	import('../base/react/preview-card/root/PreviewCardContext.svelte.js').PreviewCardRootContext;
