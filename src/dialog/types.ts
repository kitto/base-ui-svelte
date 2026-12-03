// Public types for Dialog, following Base UI 1.9's `Dialog.*.Props` and `Dialog.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { InteractionType } from '../base/utils/useEnhancedClickHandler.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type { DialogHandle } from '../base/react/dialog/store/DialogHandle.js';
import type {
	DialogRootProps as BaseDialogRootProps,
	DialogRootActions,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
} from '../base/react/dialog/root/DialogRoot.js';

export type {
	DialogHandle,
	DialogRootActions,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
};

/** A focus target: a boolean, an element ref, or a function of the interaction type. */
export type DialogFocusTarget<Arg = InteractionType> =
	| boolean
	| { current: HTMLElement | null }
	| ((interactionType: Arg) => boolean | HTMLElement | null | void)
	| undefined;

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

export interface DialogRootState {}

export type DialogRootProps<Payload = unknown> = BaseDialogRootProps<Payload>;

export interface DialogTriggerState {
	/** Whether the dialog is currently disabled. */
	disabled: boolean;
	/** Whether the dialog is currently open. */
	open: boolean;
}

export interface DialogTriggerProps<Payload = unknown>
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<DialogTriggerState, HTMLElement> {
	/** A handle to associate the trigger with a dialog. */
	handle?: DialogHandle<Payload> | undefined;
	/** A payload to pass to the dialog when it is opened. */
	payload?: Payload | undefined;
	/** ID of the trigger. In addition to being forwarded to the rendered element, it is also used to specify the active trigger for the dialogs in controlled mode (with the `Dialog.Root` `triggerId` prop). */
	id?: string | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface DialogPortalState {}

export interface DialogPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DialogPortalState, HTMLDivElement> {
	/** Whether to keep the portal mounted in the DOM while the popup is hidden. @default false */
	keepMounted?: boolean | undefined;
	/** A parent element to render the portal element into. */
	container?:
		| HTMLElement
		| ShadowRoot
		| { current: HTMLElement | ShadowRoot | null }
		| null
		| undefined;
	children?: Snippet | undefined;
}

export interface DialogBackdropState {
	/** Whether the dialog is currently open. */
	open: boolean;
	transitionStatus: TransitionStatus;
}

export interface DialogBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DialogBackdropState, HTMLDivElement> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface DialogViewportState {
	/** Whether the dialog is currently open. */
	open: boolean;
	transitionStatus: TransitionStatus;
	/** Whether the dialog is nested within a parent dialog. */
	nested: boolean;
	/** Whether the dialog has nested dialogs open. */
	nestedDialogOpen: boolean;
}

export interface DialogViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DialogViewportState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface DialogPopupState {
	/** Whether the dialog is currently open. */
	open: boolean;
	transitionStatus: TransitionStatus;
	/** Whether the dialog is nested within a parent dialog. */
	nested: boolean;
	/** Whether the dialog has nested dialogs open. */
	nestedDialogOpen: boolean;
}

export interface DialogPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<DialogPopupState, HTMLDivElement> {
	/**
	 * Determines the element to focus when the dialog is opened.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 */
	initialFocus?: DialogFocusTarget | undefined;
	/**
	 * Determines the element to focus when the dialog is closed.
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

export interface DialogTitleState {}

export interface DialogTitleProps
	extends
		ElementAttributes<HTMLHeadingElement>,
		BaseUIComponentProps<DialogTitleState, HTMLHeadingElement> {
	children?: Snippet | undefined;
}

export interface DialogDescriptionState {}

export interface DialogDescriptionProps
	extends
		ElementAttributes<HTMLParagraphElement>,
		BaseUIComponentProps<DialogDescriptionState, HTMLParagraphElement> {
	children?: Snippet | undefined;
}

export interface DialogCloseState {
	/** Whether the button is currently disabled. */
	disabled: boolean;
}

export interface DialogCloseProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<DialogCloseState, HTMLElement> {
	/** Whether the button should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}
