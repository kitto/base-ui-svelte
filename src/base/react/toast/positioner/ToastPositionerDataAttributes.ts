// Ported from mui/base-ui packages/react/src/toast/positioner/ToastPositionerDataAttributes.ts @ v1.9.0
import { CommonPopupDataAttributes } from '../../utils/popupStateMapping.js';

/**
 * Present when the anchor is hidden.
 */
export const anchorHidden = CommonPopupDataAttributes.anchorHidden;
/**
 * Indicates which side the toast is positioned relative to the trigger.
 * @type {'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start'}
 */
export const side = CommonPopupDataAttributes.side;
/**
 * Indicates how the toast is aligned relative to specified side.
 * @type {'start' | 'center' | 'end'}
 */
export const align = CommonPopupDataAttributes.align;
