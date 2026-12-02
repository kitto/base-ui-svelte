// Ported from mui/base-ui packages/react/src/combobox/utils/stateAttributesMapping.ts @ v1.9.0
import { pressableTriggerOpenStateMapping } from '../../utils/popupStateMapping.js';
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { Side } from '../../internals/useAnchorPositioning.svelte.js';
import { fieldValidityMapping } from '../../internals/field-constants/constants.js';
import * as ComboboxInputDataAttributes from '../input/ComboboxInputDataAttributes.js';

export const triggerStateAttributesMapping = {
	...pressableTriggerOpenStateMapping,
	...fieldValidityMapping,
	popupSide: (side: Side | null) =>
		side ? { [ComboboxInputDataAttributes.popupSide]: side } : null,
	listEmpty: (empty: boolean) => (empty ? { [ComboboxInputDataAttributes.listEmpty]: '' } : null),
} satisfies StateAttributesMapping<{
	open: boolean;
	valid: boolean | null;
	popupSide: Side | null;
	listEmpty: boolean;
	placeholder: boolean;
}>;
