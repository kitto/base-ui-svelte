// Ported from mui/base-ui packages/react/src/utils/valueToPercent.ts @ v1.9.0
export function valueToPercent(value: number, min: number, max: number) {
	return ((value - min) * 100) / (max - min);
}
