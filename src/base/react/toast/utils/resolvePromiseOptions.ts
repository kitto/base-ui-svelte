// Ported from mui/base-ui packages/react/src/toast/utils/resolvePromiseOptions.ts @ v1.9.0
import type { ToastManagerUpdateOptions } from '../useToastManager.svelte.js';

export function resolvePromiseOptions<T, Data extends object>(
	options:
		| string
		| ToastManagerUpdateOptions<Data>
		| ((result: T) => string | ToastManagerUpdateOptions<Data>),
	result?: T,
): ToastManagerUpdateOptions<Data> {
	if (typeof options === 'string') {
		return {
			description: options,
		};
	}

	if (typeof options === 'function') {
		const resolvedOptions = options(result as T);
		return typeof resolvedOptions === 'string' ? { description: resolvedOptions } : resolvedOptions;
	}

	return options;
}
