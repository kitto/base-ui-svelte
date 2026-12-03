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

	it("prefers the control in the popup's own shadow root to a document one naming the same id", () => {
		const host = document.createElement('div');
		const unrelated = document.createElement('div');
		document.body.append(host, unrelated);
		try {
			unrelated.innerHTML =
				'<button aria-controls="submenu">Other</button><div id="submenu"></div>';
			const shadow = host.attachShadow({ mode: 'open' });
			shadow.innerHTML =
				'<div id="container"><button aria-controls="submenu">Open</button></div>' +
				'<div id="submenu"><input id="inside-submenu" /></div>';
			const handler = vi.fn();
			const cleanup = relayNestedPopupEvents(['keydown'], () => ({ keydown: handler }))(
				shadow.getElementById('container')!,
			);

			shadow
				.getElementById('inside-submenu')!
				.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }),
				);

			expect(handler).toHaveBeenCalledTimes(1);
			cleanup?.();
		} finally {
			host.remove();
			unrelated.remove();
		}
	});

	it('hands an event to the nearest popup first, though portaled popups are DOM siblings', () => {
		const root = document.createElement('div');
		root.innerHTML =
			'<div id="outer"><button aria-controls="middle">Open</button></div>' +
			'<div id="middle"><div id="middle-list"><button aria-controls="inner">More</button></div></div>' +
			'<div id="inner"><input id="deep" /></div>';
		document.body.append(root);
		const calls: string[] = [];
		// The outer container registers first, as it mounts first.
		const cleanups = ['outer', 'middle-list'].map((id) =>
			relayNestedPopupEvents(['keydown'], () => ({
				keydown: (event) => {
					calls.push(id);
					if (id === 'middle-list') event.stopPropagation();
				},
			}))(document.getElementById(id)!),
		);
		try {
			document
				.getElementById('deep')!
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
			expect(calls).toEqual(['middle-list']);
		} finally {
			cleanups.forEach((cleanup) => cleanup?.());
			root.remove();
		}
	});
});
