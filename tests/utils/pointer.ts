// Ported from mui/base-ui packages/react/test/pointer.ts @ v1.9.0 (the helpers ported tests use so far).
import { createEvent } from '@testing-library/dom';
import { fireEvent } from './index.js';

export function enterWithMouse(element: HTMLElement, init?: MouseEventInit) {
	fireEvent.pointerEnter(element, { pointerType: 'mouse', ...init });
	fireEvent.mouseEnter(element, init);
	fireEvent.mouseMove(element, init);
}

export function moveMouse(from: HTMLElement, to: HTMLElement) {
	fireEvent.pointerLeave(from, { pointerType: 'mouse', relatedTarget: to });
	fireEvent.mouseLeave(from, { relatedTarget: to });
	fireEvent.pointerEnter(to, { pointerType: 'mouse', relatedTarget: from });
	fireEvent.mouseEnter(to, { relatedTarget: from });
	fireEvent.mouseMove(to);
}

/**
 * Presses an element the way a touch screen does before the click: a touch `pointerdown`
 * followed by the compatibility `mousedown`.
 */
// `timeStamp` is required: omitting it would leave the event stamped off the runner's real clock,
// which is the exact dependency these helpers exist to remove, and would do so silently.
type PointerInit = PointerEventInit & { timeStamp: number };

function firePointerEvent(
	type: 'pointerDown' | 'pointerMove' | 'pointerUp',
	element: Element,
	init: PointerInit,
) {
	const { timeStamp, ...eventInit } = init;

	if (!(timeStamp > 0)) {
		throw new Error(`firePointer: timeStamp must be greater than 0, received ${timeStamp}.`);
	}

	const event = createEvent[type](element, eventInit);

	// `timeStamp` is read-only and not part of `PointerEventInit`, so passing it through `fireEvent`
	// drops it silently.
	Object.defineProperty(event, 'timeStamp', { value: timeStamp });

	return fireEvent(element, event);
}

/**
 * Fires pointer events that honor the `timeStamp` given to them, so that tests asserting on
 * gesture velocity describe a fixed timeline instead of inheriting the runner's real timing.
 */
export const firePointer = {
	down: (element: Element, init: PointerInit) => firePointerEvent('pointerDown', element, init),
	move: (element: Element, init: PointerInit) => firePointerEvent('pointerMove', element, init),
	up: (element: Element, init: PointerInit) => firePointerEvent('pointerUp', element, init),
};

export function pressWithTouch(element: HTMLElement) {
	fireEvent.pointerDown(element, { pointerType: 'touch' });
	fireEvent.mouseDown(element);
}
