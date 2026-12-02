// Svelte port of packages/react/src/toolbar/root/ToolbarRootContext.ts @ v1.9.0
// PORT: `Toolbar.Root` is not ported yet, so nothing sets this context and Menu reads `undefined`.
import { getContext, setContext } from 'svelte';
import type { Orientation } from '../../internals/types.js';

export interface ToolbarRootContext {
	disabled: boolean;
	orientation: Orientation;
}

const ToolbarRootContextKey = Symbol('ToolbarRootContext');

export function setToolbarRootContext(value: ToolbarRootContext | undefined) {
	setContext(ToolbarRootContextKey, value);
}

export function useToolbarRootContext(optional?: false): ToolbarRootContext;
export function useToolbarRootContext(optional: true): ToolbarRootContext | undefined;
export function useToolbarRootContext(optional?: boolean) {
	const context = getContext<ToolbarRootContext | undefined>(ToolbarRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: ToolbarRootContext is missing. Toolbar parts must be placed within <Toolbar.Root>.',
		);
	}

	return context;
}
