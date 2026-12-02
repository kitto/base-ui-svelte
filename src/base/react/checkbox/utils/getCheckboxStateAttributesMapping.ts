// Ported from mui/base-ui packages/react/src/checkbox/utils/getCheckboxStateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../../../internal/render.js';
import type { CheckboxRootState } from '../../../../checkbox/types.js';
import { fieldValidityMapping } from '../../internals/field-constants/constants.js';
import * as CheckboxRootDataAttributes from '../root/CheckboxRootDataAttributes.js';

export function getCheckboxStateAttributesMapping(
	state: CheckboxRootState,
): StateAttributesMapping<CheckboxRootState> {
	return {
		checked(value): Record<string, string> {
			if (state.indeterminate) {
				// `data-indeterminate` is already handled by the `indeterminate` prop.
				return {};
			}

			if (value) {
				return { [CheckboxRootDataAttributes.checked]: '' };
			}

			return { [CheckboxRootDataAttributes.unchecked]: '' };
		},
		...fieldValidityMapping,
	};
}
