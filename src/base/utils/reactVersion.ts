// Svelte port of packages/utils/src/reactVersion.ts @ v1.9.0
// There is no React here. Callers branch on old-React workarounds, so report the newest.
type SupportedVersions = 17 | 18 | 19;

export function isReactVersionAtLeast(_reactVersionToCheck: SupportedVersions): boolean {
	return true;
}
