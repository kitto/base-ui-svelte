// Svelte-only: the relay that stands in for React's event bubbling through portals
// (src/base/react/internals/portalEventRelay.ts).
import { describe, expect, it, vi } from 'vitest';
import { relayNestedPopupEvents } from '../src/base/react/internals/portalEventRelay.js';

describe('relayNestedPopupEvents', () => {
	it('relays events from a nested popup in an iframe document', () => {
		const iframe = document.createElement('iframe');
		document.body.appendChild(iframe);
		try {
			const win = iframe.contentWindow as Window & typeof globalThis;
			const doc = win.document;
			doc.body.innerHTML =
				'<div id="container"><button aria-controls="popup">Open</button></div>' +
				'<div id="popup"><input id="inside" /></div>';
			const handler = vi.fn();
			const cleanup = relayNestedPopupEvents(['keydown'], () => ({ keydown: handler }))(
				doc.getElementById('container')!,
			);

			doc
				.getElementById('inside')!
				.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

			expect(handler).toHaveBeenCalledTimes(1);
			cleanup?.();
		} finally {
			iframe.remove();
		}
	});

	it('relays events from a document popup controlled from inside a shadow root', () => {
		const host = document.createElement('div');
		const popup = document.createElement('div');
		document.body.append(host, popup);
		try {
			const shadow = host.attachShadow({ mode: 'open' });
			shadow.innerHTML = '<div id="container"><button aria-controls="submenu">Open</button></div>';
			popup.id = 'submenu';
			popup.innerHTML = '<input id="inside-submenu" />';
			const handler = vi.fn();
			const cleanup = relayNestedPopupEvents(['keydown'], () => ({ keydown: handler }))(
				shadow.getElementById('container')!,
			);

			document
				.getElementById('inside-submenu')!
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

			expect(handler).toHaveBeenCalledTimes(1);
			cleanup?.();
		} finally {
			host.remove();
			popup.remove();
		}
	});
});
