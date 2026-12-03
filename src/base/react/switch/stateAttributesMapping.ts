// Ported from mui/base-ui packages/react/src/switch/stateAttributesMapping.ts @ v1.9.0
import type { SwitchRootState } from '../../../switch/types.js';
import type { StateAttributesMapping } from '../../../internal/render.js';
import { fieldValidityMapping } from '../internals/field-constants/constants.js';
import * as SwitchRootDataAttributes from './root/SwitchRootDataAttributes.js';

export const stateAttributesMapping: StateAttributesMapping<SwitchRootState> = {
	...fieldValidityMapping,
	checked(value): Record<string, string> {
		if (value) {
			return { [SwitchRootDataAttributes.checked]: '' };
		}

		return { [SwitchRootDataAttributes.unchecked]: '' };
	},
};
