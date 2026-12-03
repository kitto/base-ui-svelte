// Ported from mui/base-ui packages/react/src/toast/provider/ToastProviderContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';
import type { ToastStore } from '../store.js';

export type ToastContext = ToastStore;

const ToastContextKey = Symbol('ToastContext');

export function setToastProviderContext(store: ToastStore) {
	setContext(ToastContextKey, store);
}

export function useToastProviderContext() {
	const context = getContext<ToastContext | undefined>(ToastContextKey);
	if (!context) {
		throw new Error('Base UI: useToastManager must be used within <Toast.Provider>.');
	}
	return context;
}
