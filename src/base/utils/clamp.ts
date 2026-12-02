// Ported from mui/base-ui packages/utils/src/clamp.ts @ v1.9.0
export function clamp(
	val: number,
	min: number = Number.MIN_SAFE_INTEGER,
	max: number = Number.MAX_SAFE_INTEGER,
): number {
	return Math.max(min, Math.min(val, max));
}
