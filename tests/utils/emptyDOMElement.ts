import { expect } from 'vitest';

/**
 * `expect(element).toBeEmptyDOMElement()` for Svelte output. jest-dom skips comment nodes, which
 * React never leaves; Svelte also leaves empty text nodes inside an element as block anchors
 * (`<svelte:element>` always appends one). This asserts the same thing: no child node other than
 * comments and empty text.
 */
export function expectEmptyDOMElement(element: Element) {
	const rendered = [...element.childNodes].filter(
		(node) =>
			node.nodeType !== Node.COMMENT_NODE &&
			!(node.nodeType === Node.TEXT_NODE && node.textContent === ''),
	);
	expect(rendered, `expected an empty element, received ${element.innerHTML}`).toHaveLength(0);
}
