// Ported from mui/base-ui packages/react/src/collapsible/root/CollapsibleRootContext.ts @ v1.9.0
// Svelte: the root sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { UseCollapsibleRootReturnValue } from './useCollapsibleRoot.svelte.js';
import type {
	CollapsibleRootChangeEventDetails,
	CollapsibleRootState,
} from '../../../../collapsible/types.js';

export interface CollapsibleRootContext extends UseCollapsibleRootReturnValue {
	onOpenChange: (open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void;
	readonly state: CollapsibleRootState;
}

const CollapsibleRootContextKey = Symbol('CollapsibleRootContext');

export function setCollapsibleRootContext(value: CollapsibleRootContext) {
	setContext(CollapsibleRootContextKey, value);
}

export function useCollapsibleRootContext() {
	const context = getContext<CollapsibleRootContext | undefined>(CollapsibleRootContextKey);
	if (context === undefined) {
		throw new Error(
			'Base UI: CollapsibleRootContext is missing. Collapsible parts must be placed within <Collapsible.Root>.',
		);
	}

	return context;
}
