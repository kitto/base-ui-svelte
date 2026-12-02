// Ported from mui/base-ui packages/react/src/toast/positioner/ToastPositionerContext.ts @ v1.9.0
// Svelte: the context is the anchor positioning result, whose fields are getters.
import { getContext, setContext } from 'svelte';
import type { UseAnchorPositioningReturnValue } from '../../internals/useAnchorPositioning.svelte.js';

export type ToastPositionerContext = Pick<
	UseAnchorPositioningReturnValue,
	'side' | 'align' | 'arrowRef' | 'arrowUncentered' | 'arrowStyles'
>;

const ToastPositionerContextKey = Symbol('ToastPositionerContext');

export function setToastPositionerContext(value: ToastPositionerContext) {
	setContext(ToastPositionerContextKey, value);
}

export function useToastPositionerContext() {
	const context = getContext<ToastPositionerContext | undefined>(ToastPositionerContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: ToastPositionerContext is missing. ToastPositioner parts must be placed within <Toast.Positioner>.',
		);
	}
	return context;
}
