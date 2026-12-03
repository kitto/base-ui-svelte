// Svelte port of packages/react/src/floating-ui-react/components/FloatingTree.tsx @ v1.9.0
// The hooks live here; the providers are FloatingTree.svelte and FloatingNode.svelte.
import { getContext, setContext } from 'svelte';
import { useId } from '../../../utils/useId.js';
import type { FloatingNodeType, FloatingTreeType } from '../types.js';
import type { FloatingTreeStore } from './FloatingTreeStore.js';

const FloatingNodeContext = Symbol('FloatingNodeContext');
const FloatingTreeContext = Symbol('FloatingTreeContext');

/** Read through getters so a provider's later `id` is seen. */
interface FloatingNodeContextValue {
	readonly id: string | undefined;
	readonly parentId: string | null;
}

export function setFloatingNodeContext(value: FloatingNodeContextValue) {
	setContext(FloatingNodeContext, value);
}

export function setFloatingTreeContext(tree: FloatingTreeType) {
	setContext(FloatingTreeContext, tree);
}

/**
 * Returns the parent node id for nested floating elements, if available.
 * Returns `null` for top-level floating elements.
 */
export const useFloatingParentNodeId = (): string | null =>
	getContext<FloatingNodeContextValue | undefined>(FloatingNodeContext)?.id || null;

/**
 * Returns the nearest floating tree context, if available.
 */
export const useFloatingTree = (externalTree?: FloatingTreeStore): FloatingTreeType | null => {
	const contextTree = (getContext(FloatingTreeContext) as FloatingTreeType | undefined) ?? null;
	return externalTree ?? contextTree;
};

/**
 * Registers a node into the `FloatingTree`, returning its id.
 * Svelte port: call during component init. `generatedId` is the component's `$props.id()`.
 * @see https://floating-ui.com/docs/FloatingTree
 */
export function useFloatingNodeId(
	externalTree?: FloatingTreeStore,
	generatedId?: string,
): string | undefined {
	const id = useId(undefined, undefined, generatedId);
	const tree = useFloatingTree(externalTree);
	const parentId = useFloatingParentNodeId();

	$effect.pre(() => {
		if (!id) {
			return undefined;
		}

		const node: FloatingNodeType = { id, parentId };
		tree?.addNode(node);
		return () => {
			tree?.removeNode(node);
		};
	});

	return id;
}
