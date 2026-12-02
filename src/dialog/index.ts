export * as Dialog from './index.parts.js';
export { createDialogHandle } from '../base/react/dialog/store/DialogHandle.js';

export type {
	DialogRootProps,
	DialogTriggerProps,
	DialogPortalProps,
	DialogBackdropProps,
	DialogViewportProps,
	DialogPopupProps,
	DialogTitleProps,
	DialogDescriptionProps,
	DialogCloseProps,
	DialogHandle,
	DialogRootActions,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
	DialogTriggerState,
	DialogBackdropState,
	DialogViewportState,
	DialogPopupState,
	DialogTitleState,
	DialogDescriptionState,
	DialogCloseState,
	DialogFocusTarget,
} from './types.js';

/** The base-ui-svelte name for `Dialog.createHandle`. */
export { createDialogHandle as createHandle } from '../base/react/dialog/store/DialogHandle.js';
