// Ported from mui/base-ui packages/utils/src/inertValue.ts @ v1.9.0
import { isReactVersionAtLeast } from './reactVersion.js';

export function inertValue(value?: boolean): boolean | undefined {
	if (isReactVersionAtLeast(19)) {
		return value;
	}
	// compatibility with React < 19
	return (value ? 'true' : undefined) as boolean | undefined;
}
