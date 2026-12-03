// Ported from mui/base-ui packages/react/src/utils/usePositioner.tsx @ v1.9.0
// PORT: Base UI's hook renders the positioner through `useRenderElement`. Here it returns the
// shared props, and a positioner part renders `RenderElement` with `tag="div"`, these props
// before its own, and `stateAttributesMapping={popupStateMapping}`.
import type * as React from '../../shims/react.js';
import { getDisabledMountTransitionStyles } from '../internals/getDisabledMountTransitionStyles.js';
import type { TransitionStatus } from '../internals/useTransitionStatus.svelte.js';

interface UsePositionerOptions {
	styles: React.CSSProperties;
	transitionStatus: TransitionStatus;
	hidden?: boolean | undefined;
	inert?: boolean | undefined;
}

/**
 * The shared outer Positioner element props used by popup components: the common role, hidden
 * state, transition styles and optional inert styling.
 */
export function getPositionerProps({
	styles,
	transitionStatus,
	hidden,
	inert = false,
}: UsePositionerOptions): Array<Record<string, unknown>> {
	const style: React.CSSProperties = { ...styles };

	if (inert) {
		style.pointerEvents = 'none';
	}

	return [
		{ role: 'presentation', hidden, style },
		getDisabledMountTransitionStyles(transitionStatus),
	];
}
