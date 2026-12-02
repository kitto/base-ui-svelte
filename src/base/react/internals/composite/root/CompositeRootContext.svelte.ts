// Svelte port of packages/react/src/internals/composite/root/CompositeRootContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';

export interface CompositeRootContext {
	highlightedIndex: number;
	onHighlightedIndexChange: (index: number, shouldScrollIntoView?: boolean) => void;
	highlightItemOnHover: boolean;
	/**
	 * Makes it possible to control composite components using events that don't originate from their children.
	 * For example, a Menubar with detached triggers may define its Menu.Root outside of CompositeRoot.
	 * Keyboard events that occur within this menu won't normally be captured by the CompositeRoot,
	 * so they need to be forwarded manually using this function.
	 */
	relayKeyboardEvent: (event: KeyboardEvent) => void;
}

const CompositeRootContextKey = Symbol('CompositeRootContext');

export function setCompositeRootContext(value: CompositeRootContext) {
	setContext(CompositeRootContextKey, value);
}

export function useCompositeRootContext(optional: true): CompositeRootContext | undefined;
export function useCompositeRootContext(optional?: false): CompositeRootContext;
export function useCompositeRootContext(optional = false) {
	const context = getContext<CompositeRootContext | undefined>(CompositeRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: CompositeRootContext is missing. Composite parts must be placed within <Composite.Root>.',
		);
	}

	return context;
}
