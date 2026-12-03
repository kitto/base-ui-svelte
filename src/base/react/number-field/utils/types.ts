// Ported from mui/base-ui packages/react/src/number-field/utils/types.ts @ v1.9.0
import type * as React from '../../../shims/react.js';
import type { REASONS } from '../../internals/reasons.js';

export type Direction = -1 | 1;

export type DirectionalChangeReason =
	| typeof REASONS.incrementPress
	| typeof REASONS.decrementPress
	| typeof REASONS.wheel
	| typeof REASONS.scrub
	| typeof REASONS.keyboard;

export interface ChangeEventCustomProperties {
	direction?: Direction | undefined;
}

export interface IncrementValueParameters {
	direction: Direction;
	event?: Event | React.SyntheticEvent | undefined;
	reason: DirectionalChangeReason;
	currentValue?: number | null | undefined;
}

export interface EventWithOptionalKeyState {
	altKey?: boolean | undefined;
	shiftKey?: boolean | undefined;
}
