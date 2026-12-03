// Ported from mui/base-ui packages/react/src/utils/useAnchoredPopupScrollLock.ts @ v1.9.0
// Svelte: arguments come through getters. Call during component init.
import { ownerDocument } from '../../utils/owner.js';
import { useScrollLock } from '../../utils/useScrollLock.svelte.js';
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect.svelte.js';

// Touch-opened popups normally avoid scroll locking so users can still swipe outside to dismiss.
// This hook re-enables scroll lock only when the popup is effectively full-width.
// Treat popups with up to 20px of total horizontal gutter as full-width so common ~10px side
// padding still locks scroll, since that leaves too little outside space for a reliable swipe.
const VIEWPORT_WIDTH_TOLERANCE_PX = 20;

/**
 * Manages scroll lock for anchored popups. For non-touch opens, scroll lock is applied when
 * enabled. For touch opens, scroll lock is applied only when the positioner width is effectively
 * viewport-sized.
 */
export function useAnchoredPopupScrollLock(
	getEnabled: () => boolean,
	getTouchOpen: () => boolean,
	getPositionerElement: () => HTMLElement | null,
	getReferenceElement: () => Element | null,
) {
	let touchOpenShouldLockScroll = $state(false);

	useIsoLayoutEffect(
		() => {
			const enabled = getEnabled();
			const touchOpen = getTouchOpen();
			const positionerElement = getPositionerElement();
			if (!enabled || !touchOpen || positionerElement == null) {
				touchOpenShouldLockScroll = false;
				return;
			}

			const viewportWidth = ownerDocument(positionerElement).documentElement.clientWidth;
			const popupWidth = positionerElement.offsetWidth;

			touchOpenShouldLockScroll =
				viewportWidth > 0 &&
				popupWidth > 0 &&
				popupWidth >= viewportWidth - VIEWPORT_WIDTH_TOLERANCE_PX;
		},
		() => [getEnabled(), getTouchOpen(), getPositionerElement()],
	);

	useScrollLock(
		() => getEnabled() && (!getTouchOpen() || touchOpenShouldLockScroll),
		getReferenceElement,
	);
}
