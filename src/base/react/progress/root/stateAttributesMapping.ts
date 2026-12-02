// Ported from mui/base-ui packages/react/src/progress/root/stateAttributesMapping.ts @ v1.9.0
import type { StateAttributesMapping } from '../../../../internal/render.js';
import type { ProgressRootState } from '../../../../progress/types.js';
import * as ProgressRootDataAttributes from './ProgressRootDataAttributes.js';

export const progressStateAttributesMapping: StateAttributesMapping<ProgressRootState> = {
	status(value): Record<string, string> | null {
		if (value === 'progressing') {
			return { [ProgressRootDataAttributes.progressing]: '' };
		}
		if (value === 'complete') {
			return { [ProgressRootDataAttributes.complete]: '' };
		}
		if (value === 'indeterminate') {
			return { [ProgressRootDataAttributes.indeterminate]: '' };
		}
		return null;
	},
};
