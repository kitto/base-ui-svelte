// Svelte port of packages/utils/src/useId.ts @ v1.9.0
// React.useId() is SSR-stable. The Svelte equivalent is `$props.id()`, which only works inside a
// component, so components pass it in as `generatedId`. The counter fallback is for ids that
// never reach server-rendered markup.
let globalId = 0;

export function useId(idOverride?: string, prefix?: string, generatedId?: string): string {
	if (idOverride != null) {
		return idOverride;
	}
	if (generatedId == null) {
		globalId += 1;
		return `${prefix ?? 'mui'}-${globalId}`;
	}
	return prefix ? `${prefix}-${generatedId}` : generatedId;
}
