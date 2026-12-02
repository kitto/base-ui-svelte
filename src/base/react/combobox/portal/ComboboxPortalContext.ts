// Svelte port of packages/react/src/combobox/portal/ComboboxPortalContext.tsx @ v1.9.0
import { getContext, setContext } from 'svelte';

const ComboboxPortalContextKey = Symbol('ComboboxPortalContext');

export function setComboboxPortalContext(value: { readonly current: boolean }) {
	setContext(ComboboxPortalContextKey, value);
}

/** Returns a getter object; read `.current` where React reads the context value. */
export function useComboboxPortalContext() {
	const context = getContext<{ readonly current: boolean } | undefined>(ComboboxPortalContextKey);
	if (context === undefined) {
		throw new Error('Base UI: <Combobox.Portal> is missing.');
	}
	return context;
}
