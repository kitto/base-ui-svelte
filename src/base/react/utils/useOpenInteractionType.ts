// Ported from mui/base-ui packages/react/src/utils/useOpenInteractionType.ts @ v1.9.0
// Svelte: `useOpenMethodTriggerProps` is a plain function. `useOpenInteractionType` is not ported
// yet; no ported part uses it.
import type { InteractionType } from '../../utils/useEnhancedClickHandler.js';
import { useEnhancedClickHandler } from '../../utils/useEnhancedClickHandler.js';
import { platform } from '../../utils/platform/index.js';

/**
 * Returns trigger props that record how the popup was opened.
 */
export function useOpenMethodTriggerProps(
	open: boolean | (() => boolean),
	setOpenMethod: (interactionType: InteractionType | null) => void,
) {
	const handleTriggerClick = (_: MouseEvent, interactionType: InteractionType) => {
		const isOpen = typeof open === 'function' ? open() : open;

		if (!isOpen) {
			setOpenMethod(
				interactionType ||
					// On iOS Safari, the hitslop around touch targets means tapping outside an element's
					// bounds does not fire `pointerdown` but does fire `mousedown`. The `interactionType`
					// will be "" in that case.
					(platform.os.ios ? 'touch' : ''),
			);
		}
	};

	const { onclick, onpointerdown } = useEnhancedClickHandler(handleTriggerClick);

	return { onclick, onpointerdown };
}
