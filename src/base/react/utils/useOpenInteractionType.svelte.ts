// Ported from mui/base-ui packages/react/src/utils/useOpenInteractionType.ts @ v1.9.0
// (`useOpenInteractionType`; `useOpenMethodTriggerProps` is in useOpenInteractionType.ts.)
// Svelte: `open` comes through a getter and the result is getter-backed. Call during init.
import type { InteractionType } from '../../utils/useEnhancedClickHandler.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';
import { useOpenMethodTriggerProps } from './useOpenInteractionType.js';

/**
 * Determines the interaction type (keyboard, mouse, touch, etc.) that opened the component.
 *
 * @param getOpen The open state of the component.
 */
export function useOpenInteractionType(getOpen: () => boolean) {
	let openMethod = $state.raw<InteractionType | null>(null);

	const triggerProps = useOpenMethodTriggerProps(getOpen, (value) => {
		openMethod = value;
	});

	// `useValueChanged`
	let previousOpen = getOpen();
	useIsoLayoutEffect(
		() => {
			const open = getOpen();
			if (previousOpen !== open && previousOpen && !open) {
				openMethod = null;
			}
			previousOpen = open;
		},
		() => [getOpen()],
	);

	return {
		get openMethod() {
			return openMethod;
		},
		triggerProps,
	};
}
