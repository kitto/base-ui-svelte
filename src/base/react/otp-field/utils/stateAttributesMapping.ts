// Ported from mui/base-ui packages/react/src/otp-field/utils/stateAttributesMapping.ts @ v1.9.0
import { fieldValidityMapping } from '../../internals/field-constants/constants.js';
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import type { OTPFieldInputState, OTPFieldRootState } from '../../../../otp-field/types.js';

export const rootStateAttributesMapping: StateAttributesMapping<OTPFieldRootState> = {
	value: () => null,
	length: () => null,
	...fieldValidityMapping,
};

export const inputStateAttributesMapping: StateAttributesMapping<OTPFieldInputState> = {
	value: () => null,
	index: () => null,
	...fieldValidityMapping,
};
