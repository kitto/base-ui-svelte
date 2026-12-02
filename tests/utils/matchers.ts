// Matchers Base UI's tests get from @mui/internal-test-utils.
import { isInaccessible, prettyDOM } from '@testing-library/dom';
import { toBeVisible as jestDomToBeVisible } from '@testing-library/jest-dom/matchers';

/** Passes when the element is excluded from the accessibility tree (hidden, aria-hidden, display: none, …). */
export function toBeInaccessible(received: Element) {
	const pass = isInaccessible(received);
	return {
		pass,
		message: () =>
			`expected element ${pass ? 'not ' : ''}to be inaccessible\n${prettyDOM(received) || ''}`,
	};
}

/**
 * Base UI's tests get `toBeVisible` from @mui/internal-test-utils, which registers it after
 * jest-dom and so replaces jest-dom's matcher. Its positive form passes unless the computed
 * `visibility` is `hidden` or `collapse` (chai-dom's `visible`); it ignores `display`, `opacity`
 * and the `hidden` attribute. Its negated form drops the `not` flag (it builds a fresh chai
 * assertion), so upstream's `not.toBeVisible()` asserts nothing useful. The positive form follows
 * upstream; the negated form keeps jest-dom's stricter check rather than copying that bug.
 */
export function toBeVisible(
	this: { isNot?: boolean } & ThisParameterType<typeof jestDomToBeVisible>,
	received: Element,
) {
	if (this.isNot || !(received instanceof Element)) {
		return jestDomToBeVisible.call(this, received);
	}
	const isAttached =
		typeof received.getRootNode === 'function'
			? received.getRootNode({ composed: true }) === document
			: document.body.contains(received);
	const actual = isAttached
		? window.getComputedStyle(received).visibility
		: (received as HTMLElement).style.visibility;
	const pass = actual !== 'hidden' && actual !== 'collapse';
	return {
		pass,
		message: () =>
			`expected element to be visible, but it was ${actual === 'hidden' ? 'hidden' : 'collapsed'}\n${prettyDOM(received) || ''}`,
	};
}
