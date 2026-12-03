export * as Tooltip from './index.parts.js';
export { createTooltipHandle } from '../base/react/tooltip/store/TooltipHandle.js';

export type {
	TooltipProviderProps,
	TooltipProviderState,
	TooltipRootProps,
	TooltipRootState,
	TooltipRootActions,
	TooltipRootChangeEventDetails,
	TooltipRootChangeEventReason,
	TooltipTriggerProps,
	TooltipTriggerState,
	TooltipPortalProps,
	TooltipPortalState,
	TooltipPositionerProps,
	TooltipPositionerState,
	TooltipPopupProps,
	TooltipPopupState,
	TooltipArrowProps,
	TooltipArrowState,
	TooltipViewportProps,
	TooltipViewportState,
	TooltipContext,
	TooltipHandle,
} from './types.js';

/** The base-ui-svelte name for `Tooltip.createHandle`. */
export { createTooltipHandle as createHandle } from '../base/react/tooltip/store/TooltipHandle.js';

export * as TooltipTriggerDataAttributes from '../base/react/tooltip/trigger/TooltipTriggerDataAttributes.js';
export * as TooltipPositionerCssVariables from '../base/react/tooltip/positioner/TooltipPositionerCssVars.js';
export * as TooltipPositionerDataAttributes from '../base/react/tooltip/positioner/TooltipPositionerDataAttributes.js';
export * as TooltipPopupDataAttributes from '../base/react/tooltip/popup/TooltipPopupDataAttributes.js';
export * as TooltipArrowDataAttributes from '../base/react/tooltip/arrow/TooltipArrowDataAttributes.js';
export * as TooltipViewportCssVariables from '../base/react/tooltip/viewport/TooltipViewportCssVars.js';
export * as TooltipViewportDataAttributes from '../base/react/tooltip/viewport/TooltipViewportDataAttributes.js';
