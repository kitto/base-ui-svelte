// Ported from mui/base-ui packages/utils/src/mergeObjects.ts @ v1.9.0
export function mergeObjects<A extends object | undefined, B extends object | undefined>(
	a: A,
	b: B,
) {
	if (a && !b) {
		return a;
	}
	if (!a && b) {
		return b;
	}
	if (a || b) {
		return { ...a, ...b };
	}
	return undefined;
}
