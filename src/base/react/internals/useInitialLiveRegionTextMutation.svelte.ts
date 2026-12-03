// Ported from mui/base-ui packages/react/src/internals/useInitialLiveRegionTextMutation.ts @ v1.9.0
// Svelte: `present` is a getter. Returns a ref object to pass in `refs`. Call during component init.
import { platform } from '../../utils/platform/index.js';
import { useTimeout } from '../../utils/useTimeout.js';

// Word Joiner is invisible and zero-width, so it forces a text mutation without shifting layout.
const LIVE_REGION_MARKER = '⁠';
// Safari VoiceOver needed roughly 200ms to reliably notice the initial polite live-region change.
export const INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY = 200;

function findLastTextNode(root: HTMLElement): Text | null {
	const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	let lastTextNode: Text | null = null;

	while (walker.nextNode()) {
		const textNode = walker.currentNode as Text;
		if (textNode.nodeValue !== '') {
			lastTextNode = textNode;
		}
	}

	return lastTextNode;
}

/**
 * Appends an invisible marker to a live region's text when it mounts, so screen readers
 * announce the initial content, and removes it shortly after.
 */
export function useInitialLiveRegionTextMutation<T extends HTMLElement>(
	present: () => boolean = () => true,
) {
	const timeout = useTimeout();
	const rootRef: { current: T | null } = { current: null };

	// Only the initial mounted announcement needs the marker; later text updates announce naturally.
	$effect(() => {
		if (!present() || platform.os.ios) {
			return undefined;
		}

		const root = rootRef.current;
		if (root == null) {
			return undefined;
		}

		const textNode = findLastTextNode(root);
		if (textNode == null) {
			return undefined;
		}

		const originalValue = textNode.data;
		const markedValue = `${originalValue}${LIVE_REGION_MARKER}`;
		textNode.nodeValue = markedValue;

		timeout.start(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY, () => {
			if (textNode.nodeValue === markedValue) {
				textNode.nodeValue = originalValue;
			}
		});

		return () => {
			timeout.clear();

			if (textNode.nodeValue === markedValue) {
				textNode.nodeValue = originalValue;
			}
		};
	});

	return rootRef;
}
