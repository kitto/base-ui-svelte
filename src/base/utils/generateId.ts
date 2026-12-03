// Ported from mui/base-ui packages/utils/src/generateId.ts @ v1.9.0
let counter = 0;
export function generateId(prefix: string) {
	counter += 1;
	return `${prefix}-${Math.random().toString(36).slice(2, 6)}-${counter}`;
}
