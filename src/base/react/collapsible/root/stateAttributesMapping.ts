// Ported from mui/base-ui packages/react/src/collapsible/root/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import { collapsibleOpenStateMapping as baseMapping } from '../../utils/collapsibleOpenStateMapping.js';
import type { CollapsibleRootState } from '../../../../collapsible/types.js';
import { transitionStatusMapping } from '../../internals/stateAttributesMapping.js';

export const collapsibleStateAttributesMapping: StateAttributesMapping<CollapsibleRootState> = {
	...baseMapping,
	...transitionStatusMapping,
};
