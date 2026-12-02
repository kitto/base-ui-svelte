// Ported from mui/base-ui packages/react/src/drawer/viewport/DrawerViewportContext.tsx @ v1.9.0
// Svelte: `swiping` and `swipeStrength` are getters on a context object created once by
// `Drawer.Viewport`.
import { getContext, setContext } from 'svelte';
import type * as React from '../../../shims/react.js';

export interface DrawerViewportContextValue {
	readonly swiping: boolean;
	readonly getDragStyles: () => React.CSSProperties;
	readonly swipeStrength: number | null;
	readonly setSwipeDismissed: (dismissed: boolean) => void;
}

const DrawerViewportContextKey = Symbol('DrawerViewportContext');

export function setDrawerViewportContext(value: DrawerViewportContextValue) {
	setContext(DrawerViewportContextKey, value);
}

export function useDrawerViewportContext() {
	return getContext<DrawerViewportContextValue | undefined>(DrawerViewportContextKey) ?? null;
}
