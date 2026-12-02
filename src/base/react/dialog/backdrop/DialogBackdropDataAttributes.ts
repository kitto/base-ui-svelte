// Ported from mui/base-ui packages/react/src/dialog/backdrop/DialogBackdropDataAttributes.ts @ v1.9.0
import { CommonPopupDataAttributes } from '../../utils/popupStateMapping.js';

/**
 * Present when the dialog is open.
 */
export const open = CommonPopupDataAttributes.open;
/**
 * Present when the dialog is closed.
 */
export const closed = CommonPopupDataAttributes.closed;
/**
 * Present when the dialog begins animating in.
 */
export const startingStyle = CommonPopupDataAttributes.startingStyle;
/**
 * Present when the dialog is animating out.
 */
export const endingStyle = CommonPopupDataAttributes.endingStyle;
