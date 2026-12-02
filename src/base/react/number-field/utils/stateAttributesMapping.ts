// Ported from mui/base-ui packages/react/src/number-field/utils/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { NumberFieldRootState } from '../../../../number-field/types.js';
import { fieldValidityMapping } from '../../internals/field-constants/constants.js';

export const stateAttributesMapping: StateAttributesMapping<NumberFieldRootState> = {
	inputValue: () => null,
	value: () => null,
	...fieldValidityMapping,
};
