// Ported from mui/base-ui packages/react/src/toolbar/group/ToolbarGroupContext.ts @ v1.9.0
import { getContext, setContext } from 'svelte';

export interface ToolbarGroupContext {
	disabled: boolean;
}

const ToolbarGroupContextKey = Symbol('ToolbarGroupContext');

export function setToolbarGroupContext(value: ToolbarGroupContext | undefined) {
	setContext(ToolbarGroupContextKey, value);
}

export function useToolbarGroupContext(): ToolbarGroupContext | undefined {
	return getContext<ToolbarGroupContext | undefined>(ToolbarGroupContextKey);
}
