// Ported from mui/base-ui packages/react/src/popover/positioner/PopoverPositioner.spec.tsx @ v1.9.0.
// JSX props become a call of the component's function type. Checked by `pnpm check`; never run.
import { Popover } from '../../src/index.js';

declare const internals: Parameters<typeof Popover.Positioner>[0];

export function positionerWithKeepMounted() {
	// @ts-expect-error - `keepMounted` should not be available
	Popover.Positioner(internals, { keepMounted: true });
}
