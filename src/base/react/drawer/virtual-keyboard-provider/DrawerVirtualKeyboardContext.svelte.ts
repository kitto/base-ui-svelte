// Ported from mui/base-ui packages/react/src/drawer/virtual-keyboard-provider/DrawerVirtualKeyboardContext.tsx @ v1.9.0
import { getContext, setContext } from 'svelte';

export interface DrawerVirtualKeyboardContext {
	onTouchStart: (event: TouchEvent) => void;
	// Driven by the viewport's native `touchmove` listener so it still fires when the
	// swipe gesture claims the event with `stopPropagation()`.
	onTouchMove: (event: TouchEvent) => void;
	onTouchEnd: (event: TouchEvent) => void;
	onTouchCancel: () => void;
}

const DrawerVirtualKeyboardContextKey = Symbol('DrawerVirtualKeyboardContext');

export function setDrawerVirtualKeyboardContext(value: DrawerVirtualKeyboardContext) {
	setContext(DrawerVirtualKeyboardContextKey, value);
}

export function useDrawerVirtualKeyboardContext() {
	return getContext<DrawerVirtualKeyboardContext | undefined>(DrawerVirtualKeyboardContextKey);
}
