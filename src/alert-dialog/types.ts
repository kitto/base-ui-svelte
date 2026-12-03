// Public types for AlertDialog, following Base UI 1.9's `AlertDialog.*.Props` and
// `AlertDialog.*.State`. Every part other than Root and Trigger is the Dialog part.
import type { DialogRootProps, DialogRootActions, DialogTriggerProps } from '../dialog/types.js';
import type { DialogRootChangeEventReason } from '../base/react/dialog/root/DialogRoot.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { AlertDialogHandle } from '../base/react/alert-dialog/handle.js';

export type { AlertDialogHandle };

export interface AlertDialogRootState {}

export interface AlertDialogRootProps<Payload = unknown> extends Omit<
	DialogRootProps<Payload>,
	'modal' | 'disablePointerDismissal' | 'onOpenChange' | 'actionsRef' | 'handle'
> {
	/**
	 * Event handler called when the alert dialog is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: AlertDialogRootChangeEventDetails) => void)
		| undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the alert dialog after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the alert dialog completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the alert dialog imperatively when called.
	 */
	actionsRef?: { current: AlertDialogRootActions | null } | undefined;
	/**
	 * A handle to associate the alert dialog with a trigger.
	 * If specified, allows external triggers to control the alert dialog's open state.
	 * Can be created with the AlertDialog.createHandle() method.
	 */
	handle?: AlertDialogHandle<Payload> | undefined;
}

export type AlertDialogRootActions = DialogRootActions;

export type AlertDialogRootChangeEventReason = DialogRootChangeEventReason;
export type AlertDialogRootChangeEventDetails =
	BaseUIChangeEventDetails<AlertDialogRootChangeEventReason> & {
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	};

export interface AlertDialogTriggerProps<Payload = unknown> extends Omit<
	DialogTriggerProps<Payload>,
	'handle'
> {
	/**
	 * A handle to associate the trigger with an alert dialog.
	 * Can be created with the AlertDialog.createHandle() method.
	 */
	handle?: AlertDialogHandle<Payload> | undefined;
}

export type {
	DialogTriggerState as AlertDialogTriggerState,
	DialogBackdropProps as AlertDialogBackdropProps,
	DialogBackdropState as AlertDialogBackdropState,
	DialogCloseProps as AlertDialogCloseProps,
	DialogCloseState as AlertDialogCloseState,
	DialogDescriptionProps as AlertDialogDescriptionProps,
	DialogDescriptionState as AlertDialogDescriptionState,
	DialogPopupProps as AlertDialogPopupProps,
	DialogPopupState as AlertDialogPopupState,
	DialogPortalProps as AlertDialogPortalProps,
	DialogPortalState as AlertDialogPortalState,
	DialogTitleProps as AlertDialogTitleProps,
	DialogTitleState as AlertDialogTitleState,
	DialogViewportProps as AlertDialogViewportProps,
	DialogViewportState as AlertDialogViewportState,
} from '../dialog/types.js';
