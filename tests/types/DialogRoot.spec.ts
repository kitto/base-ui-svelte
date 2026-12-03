// Ported from mui/base-ui packages/react/src/dialog/root/DialogRoot.spec.tsx @ v1.9.0 (the
// `@ts-expect-error` cases). JSX props become a call of the component's function type, which infers
// generics the same way. Checked by `pnpm check`; never run.
import { Dialog } from '../../src/index.js';

const numberPayloadHandle = Dialog.createHandle<number>();
declare const internals: Parameters<typeof Dialog.Trigger>[0];

export function triggerWithInvalidPayload() {
	// @ts-expect-error
	Dialog.Trigger(internals, { handle: numberPayloadHandle, payload: 'invalid' });
}
