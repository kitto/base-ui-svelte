// Ported from mui/base-ui packages/utils/src/isElementDisabled.ts @ v1.9.0
export function isElementDisabled(element: HTMLElement | null) {
	return (
		element == null ||
		element.hasAttribute('disabled') ||
		element.getAttribute('aria-disabled') === 'true'
	);
}
