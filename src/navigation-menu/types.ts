// Public types for Navigation Menu, following Base UI 1.9's `NavigationMenu.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type {
	NavigationMenuActivationDirection,
	NavigationMenuRootChangeEventDetails,
	NavigationMenuRootChangeEventReason,
	NavigationMenuRootContext,
} from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
import type { NavigationMenuItemContextValue } from '../base/react/navigation-menu/item/NavigationMenuItemContext.svelte.js';

export type { NavigationMenuRootChangeEventDetails, NavigationMenuRootChangeEventReason };

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

/** The root context, as read by `NavigationMenu` parts. */
export type NavigationMenuContext<Value = any> = NavigationMenuRootContext<Value>;
/** The item context, as read by `NavigationMenu` item parts. */
export type NavigationMenuItemContext = NavigationMenuItemContextValue;
export type NavigationMenuOrientation = 'horizontal' | 'vertical';

export interface NavigationMenuRootState {
	/**
	 * If `true`, the popup is open.
	 */
	open: boolean;
	/**
	 * Whether the navigation menu is nested.
	 */
	nested: boolean;
}

export interface NavigationMenuRootActions {
	unmount: () => void;
	close: () => void;
}

export interface NavigationMenuRootProps<Value = any>
	extends
		ElementAttributes<HTMLElement>,
		BaseUIComponentProps<NavigationMenuRootState, HTMLElement> {
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the navigation menu popup after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onValueChange` first, otherwise the navigation menu popup completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the navigation menu imperatively when called.
	 */
	actionsRef?: { current: NavigationMenuRootActions | null } | undefined;
	/**
	 * Event handler called after any animations complete when the navigation menu is closed.
	 */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * The controlled value of the navigation menu item that should be currently open.
	 * When non-nullish, the menu will be open. When nullish, the menu will be closed.
	 * Bindable.
	 *
	 * To render an uncontrolled navigation menu, use the `defaultValue` prop instead.
	 * @default null
	 */
	value?: Value | null | undefined;
	/**
	 * The uncontrolled value of the item that should be initially selected.
	 *
	 * To render a controlled navigation menu, use the `value` prop instead.
	 * @default null
	 */
	defaultValue?: Value | null | undefined;
	/**
	 * Callback fired when the value changes.
	 */
	onValueChange?:
		| ((value: Value | null, eventDetails: NavigationMenuRootChangeEventDetails) => void)
		| undefined;
	/**
	 * How long to wait before opening the navigation popup. Specified in milliseconds.
	 * @default 50
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the navigation popup. Specified in milliseconds.
	 * @default 50
	 */
	closeDelay?: number | undefined;
	/**
	 * The orientation of the navigation menu.
	 * @default 'horizontal'
	 */
	orientation?: NavigationMenuOrientation | undefined;
	children?: Snippet | undefined;
}

export interface NavigationMenuListState {
	/**
	 * If `true`, the popup is open.
	 */
	open: boolean;
}

export interface NavigationMenuListProps
	extends
		ElementAttributes<HTMLUListElement>,
		BaseUIComponentProps<NavigationMenuListState, HTMLUListElement> {
	children?: Snippet | undefined;
}

export interface NavigationMenuItemState {}

export interface NavigationMenuItemProps
	extends
		Omit<ElementAttributes<HTMLLIElement>, 'value'>,
		BaseUIComponentProps<NavigationMenuItemState, HTMLLIElement> {
	/**
	 * A unique value that identifies this navigation menu item.
	 * If no value is provided, a unique ID will be generated automatically.
	 * Use when controlling the navigation menu programmatically.
	 */
	value?: any;
	children?: Snippet | undefined;
}

export interface NavigationMenuTriggerState {
	/**
	 * If `true`, the popup is open and the item is active.
	 */
	open: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
}

export interface NavigationMenuTriggerProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<NavigationMenuTriggerState, HTMLElement> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `false` if the rendered element is not a button (for example, `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface NavigationMenuIconState {
	/**
	 * Whether the navigation menu is open and the item is active.
	 */
	open: boolean;
}

export interface NavigationMenuIconProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<NavigationMenuIconState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

export interface NavigationMenuContentState {
	/**
	 * If `true`, the component is open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
	/**
	 * The direction of the activation.
	 */
	activationDirection: NavigationMenuActivationDirection;
}

export interface NavigationMenuContentProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NavigationMenuContentState, HTMLDivElement> {
	/**
	 * Whether to keep the content mounted in the DOM while the popup is closed.
	 * Ensures the content is present during server-side rendering for web crawlers.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface NavigationMenuLinkState {
	/**
	 * Whether the link is the currently active page.
	 */
	active: boolean;
}

export interface NavigationMenuLinkProps
	extends
		Omit<HTMLAnchorAttributes, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<NavigationMenuLinkState, HTMLElement> {
	/**
	 * Whether the link is the currently active page.
	 * @default false
	 */
	active?: boolean | undefined;
	/**
	 * Whether to close the navigation menu when the link is clicked.
	 * @default false
	 */
	closeOnClick?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface NavigationMenuPortalState {}

export interface NavigationMenuPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NavigationMenuPortalState, HTMLDivElement> {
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

export interface NavigationMenuBackdropState {
	/**
	 * If `true`, the popup is open.
	 */
	open: boolean;
	/**
	 * The transition status of the popup.
	 */
	transitionStatus: TransitionStatus;
}

export interface NavigationMenuBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NavigationMenuBackdropState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface NavigationMenuPositionerState {
	/**
	 * If `true`, the popup is open.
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
	instant: boolean;
}

export interface NavigationMenuPositionerProps
	extends
		UseAnchorPositioningSharedParameters,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NavigationMenuPositionerState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface NavigationMenuPopupState {
	/**
	 * If `true`, the popup is open.
	 */
	open: boolean;
	/**
	 * The transition status of the popup.
	 */
	transitionStatus: TransitionStatus;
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
}

export interface NavigationMenuPopupProps
	extends
		ElementAttributes<HTMLElement>,
		BaseUIComponentProps<NavigationMenuPopupState, HTMLElement> {
	children?: Snippet | undefined;
}

export interface NavigationMenuArrowState {
	/**
	 * Whether the popup is currently open.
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

export interface NavigationMenuArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NavigationMenuArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface NavigationMenuViewportState {}

export interface NavigationMenuViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<NavigationMenuViewportState, HTMLDivElement> {
	children?: Snippet | undefined;
}
