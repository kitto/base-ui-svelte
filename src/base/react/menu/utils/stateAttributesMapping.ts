// Ported from mui/base-ui packages/react/src/menu/utils/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';
import * as MenuCheckboxItemDataAttributes from '../checkbox-item/MenuCheckboxItemDataAttributes.js';

export const itemMapping: StateAttributesMapping<{ checked: boolean }> = {
	checked(value): Record<string, string> {
		if (value) {
			return {
				[MenuCheckboxItemDataAttributes.checked]: '',
			};
		}
		return {
			[MenuCheckboxItemDataAttributes.unchecked]: '',
		};
	},
	...transitionStatusMapping,
};
