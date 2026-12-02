// Ported from mui/base-ui packages/react/src/dialog/utils/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
import { popupStateMapping } from '../../utils/popupStateMapping.js';
import type { TransitionStatus } from '../../internals/useTransitionStatus.svelte.js';
import * as DialogPopupDataAttributes from '../popup/DialogPopupDataAttributes.js';

/**
 * Shared by `Dialog.Popup` and `Dialog.Viewport`, whose states have the same shape.
 * `nested` is not mapped: unmapped `true` booleans already render as `data-nested`.
 */
export const dialogStateAttributesMapping: StateAttributesMapping<{
	open: boolean;
	transitionStatus: TransitionStatus;
	nested: boolean;
	nestedDialogOpen: boolean;
}> = {
	...popupStateMapping,
	...transitionStatusMapping,
	nestedDialogOpen(value) {
		return value ? { [DialogPopupDataAttributes.nestedDialogOpen]: '' } : null;
	},
};
