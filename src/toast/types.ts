// Public types for Toast, following Base UI 1.9's `Toast.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { ToastObject, ToastNode } from '../base/react/toast/useToastManager.svelte.js';
import type { ToastManager } from '../base/react/toast/createToastManager.js';

export type {
	ToastNode,
	ToastObject,
	ToastActionProps as ToastObjectActionProps,
	ToastManagerPositionerProps,
	UseToastManagerReturnValue,
	ToastManagerAddOptions,
	ToastManagerUpdateOptions,
	ToastManagerPromiseOptions,
} from '../base/react/toast/useToastManager.svelte.js';
export type { ToastManager, ToastManagerEvent } from '../base/react/toast/createToastManager.js';
export type { ToastContext } from '../base/react/toast/provider/ToastProviderContext.svelte.js';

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

export type ToastSwipeDirection = 'up' | 'down' | 'left' | 'right';

export interface ToastProviderState {}

export interface ToastProviderProps {
	children?: Snippet | undefined;
	/**
	 * The default amount of time (in ms) before a toast is auto dismissed.
	 * A value of `0` will prevent the toast from being dismissed automatically.
	 * @default 5000
	 */
	timeout?: number | undefined;
	/**
	 * The maximum number of toasts that can be displayed at once.
	 * When the limit is exceeded, the oldest toasts are marked as `limited` (via the `data-limited`
	 * attribute) rather than removed, so they can be hidden or animated out.
	 * @default 3
	 */
	limit?: number | undefined;
	/**
	 * A global manager for toasts to use outside of a component.
	 */
	toastManager?: ToastManager | undefined;
}

export interface ToastPortalState {}

export interface ToastPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ToastPortalState, HTMLDivElement> {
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

export interface ToastViewportState {
	/**
	 * Whether toasts are expanded in the viewport.
	 */
	expanded: boolean;
}

export interface ToastViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ToastViewportState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export type ToastRootToastObject<Data extends object = any> = ToastObject<Data>;

export interface ToastRootState {
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
	/**
	 * Whether the toasts in the viewport are expanded.
	 */
	expanded: boolean;
	/**
	 * Whether the toast was limited because the toast limit was exceeded.
	 */
	limited: boolean;
	/**
	 * The type of the toast.
	 */
	type: string | undefined;
	/**
	 * Whether the toast is being swiped.
	 */
	swiping: boolean;
	/**
	 * The direction the toast is being swiped.
	 */
	swipeDirection: ToastSwipeDirection | undefined;
}

export interface ToastRootProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<ToastRootState, HTMLDivElement> {
	/**
	 * The toast to render.
	 */
	toast: ToastRootToastObject<any>;
	/**
	 * Direction(s) in which the toast can be swiped to dismiss.
	 * @default ['down', 'right']
	 */
	swipeDirection?: ToastSwipeDirection | ToastSwipeDirection[] | undefined;
	children?: Snippet | undefined;
}

export interface ToastContentState {
	/**
	 * Whether the toast viewport is expanded.
	 */
	expanded: boolean;
	/**
	 * Whether the toast is behind the frontmost toast in the stack.
	 */
	behind: boolean;
}

export interface ToastContentProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ToastContentState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ToastTitleState {
	/**
	 * The type of the toast.
	 */
	type: string | undefined;
}

export interface ToastTitleProps
	extends
		ElementAttributes<HTMLHeadingElement>,
		BaseUIComponentProps<ToastTitleState, HTMLHeadingElement> {
	/**
	 * The title content. Defaults to the toast's `title`.
	 */
	children?: ToastNode;
}

export interface ToastDescriptionState {
	/**
	 * The type of the toast.
	 */
	type: string | undefined;
}

export interface ToastDescriptionProps
	extends
		ElementAttributes<HTMLParagraphElement>,
		BaseUIComponentProps<ToastDescriptionState, HTMLParagraphElement> {
	/**
	 * The description content. Defaults to the toast's `description`.
	 */
	children?: ToastNode;
}

export interface ToastActionState {
	/**
	 * The type of the toast.
	 */
	type: string | undefined;
}

export interface ToastActionProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<ToastActionState, HTMLElement> {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The button content. The toast's `actionProps.children` take precedence.
	 */
	children?: ToastNode;
}

export interface ToastCloseState {
	/**
	 * The type of the toast.
	 */
	type: string | undefined;
}

export interface ToastCloseProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<ToastCloseState, HTMLElement> {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface ToastPositionerState {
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

export interface ToastPositionerProps
	extends
		Omit<UseAnchorPositioningSharedParameters, 'side' | 'anchor'>,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ToastPositionerState, HTMLDivElement> {
	/**
	 * An element to position the toast against.
	 */
	anchor?: Element | null | undefined;
	/**
	 * Which side of the anchor element to align the toast against.
	 * May automatically change to avoid collisions.
	 * @default 'top'
	 */
	side?: Side | undefined;
	/**
	 * The toast object associated with the positioner.
	 */
	toast: ToastObject<any>;
	children?: Snippet | undefined;
}

export interface ToastArrowState {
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

export interface ToastArrowProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<ToastArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

// base-ui-svelte type names, kept as aliases of the 1.9 types.
export type ToastData = ToastObject<any>;
export type ToastAddInput =
	import('../base/react/toast/useToastManager.svelte.js').ToastManagerAddOptions<any>;
export type ToastUpdateInput =
	import('../base/react/toast/useToastManager.svelte.js').ToastManagerUpdateOptions<any>;
export type ToastUpdateArg = ToastUpdateInput | ((prev: ToastData) => ToastUpdateInput);
export type ToastPromiseOptions<Value = any> =
	import('../base/react/toast/useToastManager.svelte.js').ToastManagerPromiseOptions<Value, any>;
export type ToastActionPropsData =
	import('../base/react/toast/useToastManager.svelte.js').ToastActionProps;
export type ToastTransitionStatus = 'starting' | 'ending';
