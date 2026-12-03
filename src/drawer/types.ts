// Public types for Drawer, following Base UI 1.9's `Drawer.*.Props` and `Drawer.*.State`.
// Trigger, Portal, Title, Description and Close are the Dialog parts.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type { DrawerHandle } from '../base/react/drawer/handle.js';
import type {
	DrawerRootProps,
	DrawerRootState,
	DrawerRootActions,
	DrawerRootChangeEventReason,
	DrawerRootChangeEventDetails,
	DrawerRootSnapPointChangeEventReason,
	DrawerRootSnapPointChangeEventDetails,
} from '../base/react/drawer/root/DrawerRoot.js';
import type {
	DrawerSwipeDirection,
	DrawerSnapPoint,
} from '../base/react/drawer/root/DrawerRootContext.svelte.js';
import type {
	DialogCloseProps,
	DialogCloseState,
	DialogDescriptionProps,
	DialogDescriptionState,
	DialogFocusTarget,
	DialogPortalProps,
	DialogPortalState,
	DialogTitleProps,
	DialogTitleState,
	DialogTriggerProps,
	DialogTriggerState,
	DialogViewportProps,
} from '../dialog/types.js';

export type {
	DrawerHandle,
	DrawerRootProps,
	DrawerRootState,
	DrawerRootActions,
	DrawerRootChangeEventReason,
	DrawerRootChangeEventDetails,
	DrawerRootSnapPointChangeEventReason,
	DrawerRootSnapPointChangeEventDetails,
	DrawerSwipeDirection,
	DrawerSnapPoint,
};

/** The base-ui-svelte name for `DrawerRootSnapPointChangeEventDetails`. */
export type DrawerSnapPointChangeEventDetails = DrawerRootSnapPointChangeEventDetails;

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export interface DrawerProviderState {}

export interface DrawerProviderProps {
	children?: Snippet | undefined;
}

export interface DrawerIndentState {
	/**
	 * Whether any drawer within the nearest <Drawer.Provider> is open.
	 */
	active: boolean;
}

export interface DrawerIndentProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DrawerIndentState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface DrawerIndentBackgroundState {
	/**
	 * Whether any drawer within the nearest <Drawer.Provider> is open.
	 */
	active: boolean;
}

export interface DrawerIndentBackgroundProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DrawerIndentBackgroundState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export type DrawerTriggerState = DialogTriggerState;

export interface DrawerTriggerProps<Payload = unknown> extends Omit<
	DialogTriggerProps<Payload>,
	'handle'
> {
	/**
	 * A handle to associate the trigger with a drawer.
	 * Can be created with the Drawer.createHandle() method.
	 */
	handle?: DrawerHandle<Payload> | undefined;
}

export type DrawerPortalState = DialogPortalState;
export type DrawerPortalProps = DialogPortalProps;

export interface DrawerBackdropState {
	/**
	 * Whether the drawer is currently open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface DrawerBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DrawerBackdropState, HTMLDivElement> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface DrawerViewportState {
	/**
	 * Whether the drawer is currently open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
	/**
	 * Whether the drawer is nested within another drawer.
	 */
	nested: boolean;
	/**
	 * Whether the drawer has nested drawers open.
	 */
	nestedDialogOpen: boolean;
}

export type DrawerViewportProps = DialogViewportProps;

export interface DrawerPopupState {
	/**
	 * Whether the drawer is currently open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
	/**
	 * Whether the active snap point is the full-height expanded state.
	 */
	expanded: boolean;
	/**
	 * Whether the drawer is nested within a parent drawer.
	 */
	nested: boolean;
	/**
	 * Whether the drawer has nested drawers open.
	 */
	nestedDrawerOpen: boolean;
	/**
	 * Whether a nested drawer is currently being swiped.
	 */
	nestedDrawerSwiping: boolean;
	/**
	 * The swipe direction used to dismiss the drawer.
	 */
	swipeDirection: DrawerSwipeDirection;
	/**
	 * Whether the drawer is being swiped.
	 */
	swiping: boolean;
}

export interface DrawerPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DrawerPopupState, HTMLDivElement> {
	/**
	 * Determines the element to focus when the drawer is opened.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 */
	initialFocus?: DialogFocusTarget | undefined;
	/**
	 * Determines the element to focus when the drawer is closed.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 */
	finalFocus?: DialogFocusTarget | undefined;
	children?: Snippet | undefined;
}

export interface DrawerContentState {}

export interface DrawerContentProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DrawerContentState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface DrawerSwipeAreaState {
	/**
	 * Whether the drawer is currently open.
	 */
	open: boolean;
	/**
	 * Whether the swipe area is currently being swiped.
	 */
	swiping: boolean;
	/**
	 * The swipe direction that opens the drawer.
	 */
	swipeDirection: DrawerSwipeDirection;
	/**
	 * Whether the swipe area is disabled.
	 */
	disabled: boolean;
}

export interface DrawerSwipeAreaProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DrawerSwipeAreaState, HTMLDivElement> {
	/**
	 * Whether the swipe area is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The swipe direction that opens the drawer.
	 * Defaults to the opposite of `Drawer.Root` `swipeDirection`.
	 */
	swipeDirection?: DrawerSwipeDirection | undefined;
	children?: Snippet | undefined;
}

export type DrawerTitleState = DialogTitleState;
export type DrawerTitleProps = DialogTitleProps;
export type DrawerDescriptionState = DialogDescriptionState;
export type DrawerDescriptionProps = DialogDescriptionProps;
export type DrawerCloseState = DialogCloseState;
export type DrawerCloseProps = DialogCloseProps;

export interface DrawerVirtualKeyboardProviderState {}

export interface DrawerVirtualKeyboardProviderProps {
	children?: Snippet | undefined;
}
