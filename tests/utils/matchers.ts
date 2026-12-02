// Matchers Base UI's tests get from @mui/internal-test-utils.
import { isInaccessible, prettyDOM } from '@testing-library/dom';

/** Passes when the element is excluded from the accessibility tree (hidden, aria-hidden, display: none, …). */
export function toBeInaccessible(received: Element) {
	const pass = isInaccessible(received);
	return {
		pass,
		message: () =>
			`expected element ${pass ? 'not ' : ''}to be inaccessible\n${prettyDOM(received) || ''}`,
	};
}
