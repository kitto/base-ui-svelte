// Ported from mui/base-ui packages/utils/src/owner.ts @ v1.9.0
export { getWindow as ownerWindow } from '@floating-ui/utils/dom';

export function ownerDocument(node: Element | null) {
	return node?.ownerDocument || document;
}
