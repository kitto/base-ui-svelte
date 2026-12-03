// Ported from mui/base-ui packages/react/src/toggle-group/ToggleGroupContext.ts @ v1.9.0
// Svelte: the group sets an object whose values are getters.
import { getContext, setContext } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { BaseUIEventReasons } from '../internals/reasons.js';

export interface ToggleGroupContext<Value> {
	value: readonly Value[];
	setGroupValue: (
		newValue: Value,
		nextPressed: boolean,
		eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
	) => void;
	disabled: boolean;
	/**
	 * Indicates whether the value has been initialized via `value` or `defaultValue` props.
	 * Used to determine if Toggle should warn users about data inconsistency problems.
	 */
	isValueInitialized: boolean;
}

const ToggleGroupContextKey = Symbol('ToggleGroupContext');

// oxlint-disable-next-line typescript/no-explicit-any -- as Base UI's ToggleGroupContext<any>
export function setToggleGroupContext(value: ToggleGroupContext<any> | undefined) {
	setContext(ToggleGroupContextKey, value);
}

export function useToggleGroupContext<Value>() {
	return getContext<ToggleGroupContext<Value> | undefined>(ToggleGroupContextKey);
}
