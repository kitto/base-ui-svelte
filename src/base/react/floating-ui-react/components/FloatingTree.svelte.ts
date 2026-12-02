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

/**
 * Read through a getter so a provider whose `externalTree` changes later is seen, as a React
 * re-render with the new tree would be.
 */
interface FloatingTreeContextValue {
	readonly current: FloatingTreeType;
}

export function setFloatingTreeContext(value: FloatingTreeContextValue) {
	setContext(FloatingTreeContext, value);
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
	const context = getContext(FloatingTreeContext) as FloatingTreeContextValue | undefined;
	return externalTree ?? context?.current ?? null;
};

/**
 * Svelte: `useFloatingTree` for hooks whose tree can change after init. Call during init; the
 * returned getter resolves the external tree, then the context's current tree, on each call, so a
 * `$derived` reading it follows the tree like React's re-render does.
 */
export function useFloatingTreeGetter(
	getExternalTree?: () => FloatingTreeStore | undefined,
): () => FloatingTreeType | null {
	const context = getContext(FloatingTreeContext) as FloatingTreeContextValue | undefined;
	return () => getExternalTree?.() ?? context?.current ?? null;
}

/**
 * Registers a node into the `FloatingTree`, returning its id.
 * Svelte port: call during component init. `generatedId` is the component's `$props.id()`.
 * @see https://floating-ui.com/docs/FloatingTree
 */
export function useFloatingNodeId(
	externalTree?: FloatingTreeStore | (() => FloatingTreeStore | undefined),
	generatedId?: string,
): string | undefined {
	const id = useId(undefined, undefined, generatedId);
	// Svelte: a getter lets the tree change after init, like a re-render with a new tree.
	const getTree = useFloatingTreeGetter(() =>
		typeof externalTree === 'function' ? externalTree() : externalTree,
	);
	const parentId = useFloatingParentNodeId();

	$effect.pre(() => {
		const tree = getTree();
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
