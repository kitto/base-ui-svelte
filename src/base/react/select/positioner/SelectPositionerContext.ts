// Svelte port of packages/react/src/select/positioner/SelectPositionerContext.ts @ v1.9.0
// Svelte: the context spreads nothing; its fields are getters over the positioner's state.
import { getContext, setContext } from 'svelte';
import type * as React from '../../../shims/react.js';
import type {
	Side,
	UseAnchorPositioningReturnValue,
} from '../../internals/useAnchorPositioning.svelte.js';

export interface SelectPositionerContext extends Omit<UseAnchorPositioningReturnValue, 'side'> {
	readonly side: 'none' | Side;
	readonly alignItemWithTriggerActive: boolean;
	setControlledAlignItemWithTrigger: (value: boolean) => void;
	scrollUpArrowRef: React.RefObject<HTMLDivElement | null>;
	scrollDownArrowRef: React.RefObject<HTMLDivElement | null>;
}

const SelectPositionerContextKey = Symbol('SelectPositionerContext');

export function setSelectPositionerContext(value: SelectPositionerContext) {
	setContext(SelectPositionerContextKey, value);
}

export function useSelectPositionerContext() {
	const context = getContext<SelectPositionerContext | undefined>(SelectPositionerContextKey);
	if (!context) {
		throw new Error(
			'Base UI: SelectPositionerContext is missing. SelectPositioner parts must be placed within <Select.Positioner>.',
		);
	}
	return context;
}
