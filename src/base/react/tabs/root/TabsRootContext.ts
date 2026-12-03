// Ported from mui/base-ui packages/react/src/tabs/root/TabsRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { CompositeMetadata } from '../../internals/composite/list/CompositeList.svelte';
import type {
	TabsRootChangeEventDetails,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabValue,
} from '../../../../tabs/types.js';

export interface TabsRootContext {
	/**
	 * The currently active tab's value.
	 */
	readonly value: TabsTabValue;
	/**
	 * Callback for setting new value.
	 */
	onValueChange: (value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => void;
	/**
	 * The component orientation (layout flow direction).
	 */
	readonly orientation: 'horizontal' | 'vertical';
	/**
	 * Gets the element of the Tab with the given value.
	 */
	getTabElementBySelectedValue: (selectedValue: TabsTabValue) => HTMLElement | null;
	/**
	 * Gets the `id` attribute of the Tab that corresponds to the given TabPanel value.
	 */
	getTabIdByPanelValue: (panelValue: TabsTabValue) => string | undefined;
	/**
	 * Gets the `id` attribute of the TabPanel that corresponds to the given Tab value.
	 */
	getTabPanelIdByValue: (tabValue: TabsTabValue) => string | undefined;
	registerMountedTabPanel: (panelValue: TabsTabValue, panelId: string) => () => void;
	setTabMap: (map: Map<Node, CompositeMetadata<TabsTabMetadata>>) => void;
	/**
	 * The position of the active tab relative to the previously active tab.
	 */
	readonly tabActivationDirection: TabsTabActivationDirection;
}

const TabsRootContextKey = Symbol('TabsRootContext');

export function setTabsRootContext(value: TabsRootContext) {
	setContext(TabsRootContextKey, value);
}

export function useTabsRootContext() {
	const context = getContext<TabsRootContext | undefined>(TabsRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: TabsRootContext is missing. Tabs parts must be placed within <Tabs.Root>.',
		);
	}

	return context;
}
