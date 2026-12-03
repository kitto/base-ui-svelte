// Svelte port of packages/react/src/context-menu/root/ContextMenuRootContext.ts @ v1.9.0
// PORT: `ContextMenu.Root` is not ported yet, so nothing sets this context and Menu reads
// `undefined`. The ported root will set it with getters for its reactive fields.
import { getContext, setContext } from 'svelte';
import type * as React from '../../../shims/react.js';
import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails.js';

export interface ContextMenuRootContext {
	anchor: { getBoundingClientRect: () => DOMRect };
	setAnchor: (anchor: ContextMenuRootContext['anchor']) => void;
	backdropRef: React.RefObject<HTMLDivElement | null>;
	internalBackdropRef: React.RefObject<HTMLDivElement | null>;
	actionsRef: React.RefObject<{
		setOpen: (nextOpen: boolean, eventDetails: BaseUIChangeEventDetails<any>) => void;
	} | null>;
	positionerRef: React.RefObject<HTMLElement | null>;
	allowMouseUpTriggerRef: React.RefObject<boolean>;
	initialCursorPointRef: React.RefObject<{ x: number; y: number } | null>;
	rootId: string | undefined;
}

const ContextMenuRootContextKey = Symbol('ContextMenuRootContext');

export function setContextMenuRootContext(value: ContextMenuRootContext | undefined) {
	setContext(ContextMenuRootContextKey, value);
}

export function useContextMenuRootContext(optional: false): ContextMenuRootContext;
export function useContextMenuRootContext(optional?: true): ContextMenuRootContext | undefined;
export function useContextMenuRootContext(optional = true) {
	const context = getContext<ContextMenuRootContext | undefined>(ContextMenuRootContextKey);
	if (context === undefined && !optional) {
		throw new Error(
			'Base UI: ContextMenuRootContext is missing. ContextMenu parts must be placed within <ContextMenu.Root>.',
		);
	}
	return context;
}
