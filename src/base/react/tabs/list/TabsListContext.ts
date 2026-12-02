// Ported from mui/base-ui packages/react/src/tabs/list/TabsListContext.ts @ v1.9.0
// Svelte: the list sets an object whose values are getters.
import { getContext, setContext } from 'svelte';

export interface TabsListContext {
	readonly activateOnFocus: boolean;
	registerIndicatorUpdateListener: (listener: () => void) => () => void;
	registerTabResizeObserverElement: (element: HTMLElement) => () => void;
	readonly tabsListElement: HTMLElement | null;
}

const TabsListContextKey = Symbol('TabsListContext');

export function setTabsListContext(value: TabsListContext) {
	setContext(TabsListContextKey, value);
}

export function useTabsListContext() {
	const context = getContext<TabsListContext | undefined>(TabsListContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: TabsListContext is missing. TabsList parts must be placed within <Tabs.List>.',
		);
	}

	return context;
}
