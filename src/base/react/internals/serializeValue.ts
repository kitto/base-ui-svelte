// Ported from mui/base-ui packages/react/src/internals/serializeValue.ts @ v1.9.0
export function serializeValue(value: unknown): string {
	if (value == null) {
		return '';
	}
	if (typeof value === 'string') {
		return value;
	}
	try {
		return JSON.stringify(value);
	} catch {
		return String(value);
	}
}
