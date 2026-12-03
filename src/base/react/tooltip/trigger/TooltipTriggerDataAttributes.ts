// Ported from mui/base-ui packages/react/src/tooltip/trigger/TooltipTriggerDataAttributes.ts @ v1.9.0
import { CommonTriggerDataAttributes } from '../../utils/popupStateMapping.js';

/**
 * Present when the corresponding tooltip is open.
 */
export const popupOpen = CommonTriggerDataAttributes.popupOpen;
/**
 * Present when the trigger is disabled, either by the `disabled` prop or by a parent `<Tooltip.Root>` component.
 */
export const triggerDisabled = 'data-trigger-disabled';
