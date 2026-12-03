// Ported from mui/base-ui packages/react/src/drawer/provider/DrawerProviderContext.ts @ v1.9.0
// Svelte: `active` is a getter on a context object created once by `Drawer.Provider`.
import { getContext, setContext } from 'svelte';

export interface DrawerProviderContext {
	readonly setDrawerOpen: (drawer: object, open: boolean) => void;
	readonly removeDrawer: (drawer: object) => void;
	readonly active: boolean;
	readonly visualStateStore: DrawerVisualStateStore;
}

const DrawerProviderContextKey = Symbol('DrawerProviderContext');

export function setDrawerProviderContext(value: DrawerProviderContext) {
	setContext(DrawerProviderContextKey, value);
}

export interface DrawerVisualState {
	swipeProgress: number;
	frontmostHeight: number;
}

export interface DrawerVisualStateStore {
	getSnapshot: () => DrawerVisualState;
	subscribe: (listener: () => void) => () => void;
	set: (state: Partial<DrawerVisualState>) => void;
}

export function useDrawerProviderContext() {
	return getContext<DrawerProviderContext | undefined>(DrawerProviderContextKey);
}
