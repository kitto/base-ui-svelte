// Ported from mui/base-ui packages/react/src/preview-card/root/PreviewCardRoot.spec.tsx @ v1.9.0 (the
// `@ts-expect-error` case). JSX props become a call of the component's function type, which infers
// generics the same way. Checked by `pnpm check`; never run.
import { PreviewCard } from '../../src/index.js';

const numberPayloadHandle = PreviewCard.createHandle<number>();
declare const internals: Parameters<typeof PreviewCard.Trigger>[0];

export function triggerWithInvalidPayload() {
	// @ts-expect-error
	PreviewCard.Trigger(internals, { handle: numberPayloadHandle, payload: 'invalid' });
}
