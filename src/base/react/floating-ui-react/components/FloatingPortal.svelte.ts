// Svelte port of the context half of packages/react/src/floating-ui-react/components/FloatingPortal.tsx @ v1.9.0
// The component is FloatingPortal.svelte.
import { getContext, setContext } from 'svelte';
import type * as React from '../../../shims/react.js';

export type FocusManagerState = null | {
	modal: boolean;
	open: boolean;
	onOpenChange(
		open: boolean,
		data?: { reason?: string | undefined; event?: Event | undefined },
	): void;
	domReference: Element | null;
	closeOnFocusOut: boolean;
};

/** Read through getters: `portalNode` is set after the portal mounts. */
export interface PortalContextValue {
	readonly portalNode: HTMLElement | null;
	setFocusManagerState(state: FocusManagerState): void;
	beforeInsideRef: React.RefObject<HTMLSpanElement | null>;
	afterInsideRef: React.RefObject<HTMLSpanElement | null>;
	beforeOutsideRef: React.RefObject<HTMLSpanElement | null>;
	afterOutsideRef: React.RefObject<HTMLSpanElement | null>;
}

const PortalContext = Symbol('PortalContext');

export function setPortalContext(value: PortalContextValue) {
	setContext(PortalContext, value);
}

export const usePortalContext = (): PortalContextValue | null =>
	getContext<PortalContextValue | undefined>(PortalContext) ?? null;
