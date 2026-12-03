// Ported from mui/base-ui packages/react/src/radio/utils/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../../../internal/render.js';
import type { TransitionStatus } from '../../internals/useTransitionStatus.svelte.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
import { fieldValidityMapping } from '../../internals/field-constants/constants.js';
import * as RadioRootDataAttributes from '../root/RadioRootDataAttributes.js';

export const stateAttributesMapping = {
	checked(value: boolean): Record<string, string> {
		if (value) {
			return { [RadioRootDataAttributes.checked]: '' };
		}
		return { [RadioRootDataAttributes.unchecked]: '' };
	},
	...transitionStatusMapping,
	...fieldValidityMapping,
} satisfies StateAttributesMapping<{
	checked: boolean;
	transitionStatus: TransitionStatus;
	valid: boolean | null;
}>;
