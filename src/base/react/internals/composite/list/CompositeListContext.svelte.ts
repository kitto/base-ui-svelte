// Svelte port of packages/react/src/internals/composite/list/CompositeListContext.ts @ v1.9.0
import { getContext, hasContext, setContext } from 'svelte';

export interface CompositeListRegistration<Metadata> {
	metadata: Metadata | null;
	index: number | null;
	label: string | null | undefined;
	textRef: { current: HTMLElement | null } | undefined;
}

export interface CompositeListContextValue<Metadata> {
	register: (node: Element, registration: CompositeListRegistration<Metadata>) => void;
	unregister: (node: Element) => void;
	subscribeMapChange: (fn: (map: Map<Element, Metadata>) => void) => () => void;
	nextIndexRef: { current: number };
}

const CompositeListContextKey = Symbol('CompositeListContext');

// Base UI's context default: an item outside a list registers nowhere.
function createDefaultContext(): CompositeListContextValue<any> {
	return {
		register: () => {},
		unregister: () => {},
		subscribeMapChange: () => () => {},
		nextIndexRef: { current: 0 },
	};
}

export function setCompositeListContext<Metadata>(value: CompositeListContextValue<Metadata>) {
	setContext(CompositeListContextKey, value);
}

export function useCompositeListContext(): CompositeListContextValue<any> {
	return hasContext(CompositeListContextKey)
		? getContext<CompositeListContextValue<any>>(CompositeListContextKey)
		: createDefaultContext();
}
