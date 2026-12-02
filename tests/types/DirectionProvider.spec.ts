// Ported from mui/base-ui packages/react/src/direction-provider/DirectionProvider.spec.tsx @ v1.9.0
// (the `@ts-expect-error` case). JSX props become a call of the component's function type.
// Checked by `pnpm check`; never run.
import { DirectionProvider } from '../../src/index.js';

declare const internals: Parameters<typeof DirectionProvider>[0];

export function invalidDirection() {
	// @ts-expect-error
	DirectionProvider(internals, { direction: 'vertical' });
}
