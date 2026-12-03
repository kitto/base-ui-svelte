// Ported from mui/base-ui packages/react/src/navigation-menu/utils/useNavigationMenuAnchorPositioning.ts @ v1.9.0
// Svelte: options come through getters. Call during component init.
import { useBaseUIFloating } from '../../floating-ui-react/hooks/useFloating.svelte.js';
import { useFloatingRootContext } from '../../floating-ui-react/hooks/useFloatingRootContext.svelte.js';
import type { FloatingRootStore } from '../../floating-ui-react/components/FloatingRootStore.js';
import type { UseFloatingOptions } from '../../floating-ui-react/types.js';
import { useAnchorPositioningWithHook } from '../../internals/useAnchorPositioning.svelte.js';
import type {
	UseAnchorPositioningParameters,
	UseAnchorPositioningReturnValue,
} from '../../internals/useAnchorPositioning.svelte.js';

function useFloatingWithFallbackStore(
	getOptions: () => UseFloatingOptions & {
		rootContext?: FloatingRootStore | undefined;
	},
) {
	const fallbackStore = useFloatingRootContext(getOptions);
	return useBaseUIFloating(() => {
		const options = getOptions();
		return { ...options, rootContext: options.rootContext || fallbackStore };
	});
}

export function useNavigationMenuAnchorPositioning(
	getParams: () => UseAnchorPositioningParameters,
): UseAnchorPositioningReturnValue {
	return useAnchorPositioningWithHook(getParams, useFloatingWithFallbackStore);
}
