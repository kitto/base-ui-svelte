// Ported from mui/base-ui packages/utils/src/useEnhancedClickHandler.ts @ v1.9.0
// Svelte: plain closures replace useCallback; handler names are Svelte's lowercase event props.
export type InteractionType = 'mouse' | 'touch' | 'pen' | 'keyboard' | '';

/**
 * Provides a cross-browser way to determine the type of the pointer used to click.
 * Safari and Firefox do not provide the PointerEvent to the click handler (they use MouseEvent) yet.
 * Additionally, this implementation detects if the click was triggered by the keyboard.
 *
 * @param handler The function to be called when the button is clicked. The first parameter is the original event and the second parameter is the pointer type.
 */
export function useEnhancedClickHandler(
	handler: (event: MouseEvent | PointerEvent, interactionType: InteractionType) => void,
) {
	let lastClickInteractionType: InteractionType = '';

	const handlePointerDown = (event: PointerEvent) => {
		if (event.defaultPrevented) {
			return;
		}

		lastClickInteractionType = event.pointerType as InteractionType;
		handler(event, event.pointerType as InteractionType);
	};

	const handleClick = (event: MouseEvent | PointerEvent) => {
		// event.detail has the number of clicks performed on the element. 0 means it was triggered by the keyboard.
		if (event.detail === 0) {
			handler(event, 'keyboard');
			return;
		}

		// PORT: Base UI branches on `'pointerType' in event`, but React's synthetic click event never
		// has `pointerType`, so it always takes the type recorded on `pointerdown`. Native click events
		// can be PointerEvents with an empty `pointerType` (user-event, synthetic clicks), so the
		// recorded type is used directly to keep React's behavior.
		handler(event, lastClickInteractionType);
		lastClickInteractionType = '';
	};

	return { onclick: handleClick, onpointerdown: handlePointerDown };
}
