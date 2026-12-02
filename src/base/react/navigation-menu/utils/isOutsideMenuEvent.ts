// Ported from mui/base-ui packages/react/src/navigation-menu/utils/isOutsideMenuEvent.ts @ v1.9.0
import type { FloatingTreeType } from '../../floating-ui-react/types.js';
import { contains, getNodeChildren } from '../../floating-ui-react/utils.js';

interface Targets {
	currentTarget: HTMLElement | null;
	relatedTarget: HTMLElement | null;
}

interface Params {
	popupElement: HTMLElement | null;
	rootRef: { current: HTMLElement | null };
	tree: FloatingTreeType | null;
	nodeId: string | undefined;
}

export function isOutsideMenuEvent({ currentTarget, relatedTarget }: Targets, params: Params) {
	const { popupElement, rootRef, tree, nodeId } = params;

	const nodeChildrenContains = tree
		? getNodeChildren(tree.nodesRef.current, nodeId).some((node) =>
				contains(node.context?.elements.floating, relatedTarget),
			)
		: false;

	if (!popupElement) {
		return !contains(rootRef.current, relatedTarget) && !nodeChildrenContains;
	}

	return (
		!contains(popupElement, currentTarget) &&
		!contains(popupElement, relatedTarget) &&
		!contains(rootRef.current, relatedTarget) &&
		!nodeChildrenContains
	);
}
