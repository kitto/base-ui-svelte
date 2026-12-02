// Ported from mui/base-ui packages/react/src/toast/utils/isRenderableNode.ts @ v1.9.0
// Svelte: content is text, a number or a snippet. A snippet always counts as renderable, since
// what it draws is only known once it runs. `hasRenderableChildren` takes the part's `render` and
// resolved children: a `render` snippet counts (it may draw its own content), a tag name does not.
export function isRenderableNode(node: unknown): boolean {
	if (node == null || typeof node === 'boolean' || node === '') {
		return false;
	}
	if (Array.isArray(node)) {
		return node.some(isRenderableNode);
	}
	return true;
}

export function hasRenderableChildren(element: unknown): boolean {
	if (element == null || typeof element !== 'object') {
		return false;
	}
	const { render, children } = element as { render?: unknown; children?: unknown };
	return typeof render === 'function' || isRenderableNode(children);
}
