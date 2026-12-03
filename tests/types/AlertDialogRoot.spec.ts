// Ported from mui/base-ui packages/react/src/alert-dialog/root/AlertDialogRoot.spec.tsx @ v1.9.0
// (the `@ts-expect-error` cases). JSX props become a call of the component's function type, which
// infers generics the same way. Checked by `pnpm check`; never run.
import { AlertDialog } from '../../src/index.js';
import { Dialog } from '../../src/index.js';

const numberPayloadHandle = AlertDialog.createHandle<number>();
const dialogHandle = Dialog.createHandle<number>();
declare const internals: Parameters<typeof AlertDialog.Trigger>[0];

export function triggerWithInvalidPayload() {
	// @ts-expect-error
	AlertDialog.Trigger(internals, { handle: numberPayloadHandle, payload: 'invalid' });
}

export function rootWithDialogHandle() {
	// @ts-expect-error Dialog handles cannot be used for alert dialogs.
	AlertDialog.Root(internals, { handle: dialogHandle });
}

export function triggerWithDialogHandle() {
	// @ts-expect-error Dialog handles cannot be used for alert dialog triggers.
	AlertDialog.Trigger(internals, { handle: dialogHandle });
}
