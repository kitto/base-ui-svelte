// Ported from mui/base-ui packages/react/src/preview-card/positioner/PreviewCardPositioner.spec.tsx @ v1.9.0.
// JSX props become a call of the component's function type. Checked by `pnpm check`; never run.
import { PreviewCard } from '../../src/index.js';

declare const internals: Parameters<typeof PreviewCard.Positioner>[0];

export function positionerWithKeepMounted() {
	// @ts-expect-error - `keepMounted` should not be available
	PreviewCard.Positioner(internals, { keepMounted: true });
}
