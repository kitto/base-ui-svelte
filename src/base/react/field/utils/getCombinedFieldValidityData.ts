// Ported from mui/base-ui packages/react/src/field/utils/getCombinedFieldValidityData.ts @ v1.9.0
import type { FieldValidityData } from '../root/FieldRoot.js';

/**
 * Combines the field's client-side, stateful validity data with the external invalid state to
 * determine the field's true validity.
 */
export function getCombinedFieldValidityData(
	validityData: FieldValidityData,
	invalid: boolean | undefined,
) {
	return {
		...validityData,
		state: {
			...validityData.state,
			valid: !invalid && validityData.state.valid,
		},
	};
}
