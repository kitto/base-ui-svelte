// Ported from mui/base-ui packages/react/src/utils/useMixedToggleClickHandler.ts @ v1.9.0
// Svelte: parameters come through a getter and the handlers are a `$derived`, read through the
// returned getter. Handler names are lowercase. Call during component init.
import { ownerDocument } from '../../utils/owner.js';
import { EMPTY_OBJECT } from '../../utils/empty.js';
import type { BaseUIEvent } from '../internals/types.js';

/**
 * Returns `click` and `mousedown` handlers that fix the behavior of triggers of popups that are toggled by different events.
 * For example, a button that opens a popup on mousedown and closes it on click.
 * This hook prevents the popup from closing immediately after the mouse button is released.
 */
export function useMixedToggleClickHandler(
	getParams: () => UseMixedToggleClickHandlerParameters,
): () => Record<string, unknown> {
	const ignoreClickRef = { current: false };

	const handlers = $derived.by(() => {
		const { enabled = true, mouseDownAction, open } = getParams();
		if (!enabled) {
			return EMPTY_OBJECT as Record<string, unknown>;
		}

		return {
			onmousedown: (event: MouseEvent) => {
				if ((mouseDownAction === 'open' && !open) || (mouseDownAction === 'close' && open)) {
					ignoreClickRef.current = true;

					ownerDocument(event.currentTarget as Element).addEventListener(
						'click',
						() => {
							ignoreClickRef.current = false;
						},
						{ once: true },
					);
				}
			},
			onclick: (event: BaseUIEvent<MouseEvent>) => {
				if (ignoreClickRef.current) {
					ignoreClickRef.current = false;
					event.preventBaseUIHandler();
				}
			},
		};
	});

	return () => handlers;
}

export interface UseMixedToggleClickHandlerParameters {
	/**
	 * Whether the mixed toggle click handler is enabled.
	 * @default true
	 */
	enabled?: boolean | undefined;
	/**
	 * Determines what action is performed on mousedown.
	 */
	mouseDownAction: 'open' | 'close';
	/**
	 * The current open state of the popup.
	 */
	open: boolean;
}

export interface UseMixedToggleClickHandlerState {}
