// Ported from mui/base-ui packages/react/test/scrollLock.ts @ v1.9.0

/**
 * Whether Base UI's scroll lock is active on the given document.
 */
export function isScrollLocked(doc: Document = document) {
	return (
		doc.documentElement.style.overflow === 'hidden' ||
		doc.documentElement.hasAttribute('data-base-ui-scroll-locked') ||
		doc.body.style.overflow === 'hidden'
	);
}
