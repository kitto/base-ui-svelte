// Ported from mui/base-ui packages/react/src/tooltip/positioner/TooltipPositioner.spec.tsx @ v1.9.0.
// JSX props become a call of the component's function type. Checked by `pnpm check`; never run.
import { Tooltip } from '../../src/index.js';

declare const internals: Parameters<typeof Tooltip.Positioner>[0];

export function positionerWithKeepMounted() {
	// @ts-expect-error - `keepMounted` should not be available
	Tooltip.Positioner(internals, { keepMounted: true });
}
