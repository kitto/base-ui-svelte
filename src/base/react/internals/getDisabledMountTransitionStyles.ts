// Ported from mui/base-ui packages/react/src/internals/getDisabledMountTransitionStyles.ts @ v1.9.0
import type * as React from '../../shims/react.js';
import { EMPTY_OBJECT } from '../../utils/empty.js';
import { DISABLED_TRANSITIONS_STYLE } from './constants.js';
import type { TransitionStatus } from './useTransitionStatus.svelte.js';

export function getDisabledMountTransitionStyles(transitionStatus: TransitionStatus): {
	style?: React.CSSProperties | undefined;
} {
	return transitionStatus === 'starting' ? DISABLED_TRANSITIONS_STYLE : EMPTY_OBJECT;
}
