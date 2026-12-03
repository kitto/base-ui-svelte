// Ported from mui/base-ui packages/react/src/tabs/root/stateAttributesMapping.ts @ v1.9.0
import type { TabsRootState } from '../../../../tabs/types.js';
import type { StateAttributesMapping } from '../../internals/getStateAttributesProps.js';
import * as TabsRootDataAttributes from './TabsRootDataAttributes.js';

export const tabsStateAttributesMapping: StateAttributesMapping<TabsRootState> = {
	tabActivationDirection: (dir) => ({
		[TabsRootDataAttributes.activationDirection]: dir,
	}),
};
