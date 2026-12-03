// Svelte-only. React's synthetic events bubble through portals along the component tree, so a press
// inside a nested popup reaches the capture handlers of every popup it is rendered inside, even when
// its DOM lives elsewhere (another portal, a closed shadow root). useDismiss relies on that to treat
// such presses as inside ("insideReactTree"). DOM events only bubble along the DOM, so popup roots
// provide a scope through context, and a capture on a nested floating element marks every
// enclosing scope.
import { getContext, setContext } from 'svelte';

const REACT_TREE_SCOPE = Symbol('base-ui-svelte.react-tree-scope');

export interface ReactTreeScope {
	readonly parent: ReactTreeScope | undefined;
	readonly marks: Set<() => void>;
}

/** Creates a scope nested in the enclosing one. Call during a popup root's initialisation. */
export function provideReactTreeScope(): ReactTreeScope {
	const scope: ReactTreeScope = {
		parent: getContext<ReactTreeScope | undefined>(REACT_TREE_SCOPE),
		marks: new Set(),
	};
	setContext(REACT_TREE_SCOPE, scope);
	return scope;
}

/** The scope of the popup root this component renders inside, if any. */
export function useReactTreeScope(): ReactTreeScope | undefined {
	return getContext<ReactTreeScope | undefined>(REACT_TREE_SCOPE);
}

/** Runs the marks of every scope that encloses `scope`, as React's capture phase would. */
export function markEnclosingScopes(scope: ReactTreeScope | undefined) {
	for (let current = scope?.parent; current; current = current.parent) {
		current.marks.forEach((mark) => mark());
	}
}
