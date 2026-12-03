// Ported from mui/base-ui packages/react/src/popover/root/PopoverRoot.spec.tsx @ v1.9.0 (the
// `@ts-expect-error` case). JSX props become a call of the component's function type, which infers
// generics the same way. Checked by `pnpm check`; never run.
import { Popover } from '../../src/index.js';

const numberPayloadHandle = Popover.createHandle<number>();
declare const internals: Parameters<typeof Popover.Trigger>[0];

export function triggerWithInvalidPayload() {
	// @ts-expect-error
	Popover.Trigger(internals, { handle: numberPayloadHandle, payload: 'invalid' });
}
