// Ported from mui/base-ui packages/react/src/toast/root/ToastRootContext.ts @ v1.9.0
// Svelte: the context fields are getters, so parts read the root's latest values.
import { getContext, setContext } from 'svelte';
import type { ToastObject } from '../useToastManager.svelte.js';

type SetStateAction<T> = T | ((prev: T) => T);

export interface ToastRootContext {
	readonly toast: ToastObject<any>;
	setTitleId: (value: SetStateAction<string | undefined>) => void;
	setDescriptionId: (value: SetStateAction<string | undefined>) => void;
	readonly visibleIndex: number;
	readonly expanded: boolean;
	recalculateHeight: (flushSync?: boolean) => void;
}

const ToastRootContextKey = Symbol('ToastRootContext');

export function setToastRootContext(value: ToastRootContext) {
	setContext(ToastRootContextKey, value);
}

export function useToastRootContext(): ToastRootContext {
	const context = getContext<ToastRootContext | undefined>(ToastRootContextKey);
	if (!context) {
		throw new Error(
			'Base UI: ToastRootContext is missing. Toast parts must be used within <Toast.Root>.',
		);
	}
	return context;
}
