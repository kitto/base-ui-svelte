// Ported from mui/base-ui packages/react/src/checkbox-group/useCheckboxGroupParent.ts @ v1.9.0
// Svelte: the parameters are a getter and the prop getters read reactive state, so callers
// that read them in a `$derived` follow the group. Call during component init.
import { untrack } from 'svelte';
import { EMPTY_ARRAY } from '../../utils/empty.js';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { BaseUIEventReasons } from '../internals/reasons.js';

export function useCheckboxGroupParent(
	params: () => UseCheckboxGroupParentParameters,
): UseCheckboxGroupParentReturnValue {
	const allValues = () => params().allValues ?? EMPTY_ARRAY;
	const value = () => params().value;

	const uncontrolledStateRef = { current: untrack(value) };
	const disabledStatesRef = { current: new Map<string, boolean>() };

	let status = $state<'on' | 'off' | 'mixed'>('mixed');
	// A `Map` rather than an object: checkbox values are consumer data, and a value like
	// `constructor` would otherwise read straight off `Object.prototype`.
	// Replace only the wrapper to rerender without cloning the growing registry.
	let childIdsState = $state.raw({
		registry: new Map<string, readonly string[]>(),
	});

	function onValueChange(
		nextValue: string[],
		eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
	) {
		params().onValueChange?.(nextValue, eventDetails);
	}

	function registerChildId(childValue: string, childId: string) {
		const childIds = untrack(() => childIdsState.registry);
		childIds.set(childValue, (childIds.get(childValue) ?? EMPTY_ARRAY).concat(childId));
		childIdsState = { registry: childIds };

		return () => {
			const nextIds = (childIds.get(childValue) ?? EMPTY_ARRAY).filter((id) => id !== childId);
			if (nextIds.length === 0) {
				childIds.delete(childValue);
			} else {
				childIds.set(childValue, nextIds);
			}
			childIdsState = { registry: childIds };
		};
	}

	const getParentProps: UseCheckboxGroupParentReturnValue['getParentProps'] = () => {
		const currentAllValues = allValues();
		const currentValue = value();
		const checked = currentValue.length === currentAllValues.length;
		const indeterminate =
			currentValue.length !== currentAllValues.length && currentValue.length > 0;
		const registry = childIdsState.registry;

		return {
			indeterminate,
			checked,
			// Children report their own rendered id, so a custom `id` survives and no unmounted
			// element is named.
			'aria-controls':
				currentAllValues.flatMap((v) => registry.get(v) ?? EMPTY_ARRAY).join(' ') || undefined,
			onCheckedChange(_, eventDetails) {
				const uncontrolledState = uncontrolledStateRef.current;

				// None except the disabled ones that are checked, which can't be changed.
				const none = currentAllValues.filter(
					(v) => disabledStatesRef.current.get(v) && uncontrolledState.includes(v),
				);
				// "All" that are valid:
				// - any that aren't disabled
				// - disabled ones that are checked
				const all = currentAllValues.filter(
					(v) => !disabledStatesRef.current.get(v) || uncontrolledState.includes(v),
				);

				const allOnOrOff =
					uncontrolledState.length === all.length || uncontrolledState.length === 0;

				if (allOnOrOff) {
					if (currentValue.length === all.length) {
						onValueChange(none, eventDetails);
					} else {
						onValueChange(all, eventDetails);
					}
					return;
				}

				let nextStatus: 'on' | 'off' | 'mixed' = 'mixed';
				let nextValue = uncontrolledState;

				const currentStatus = untrack(() => status);
				if (currentStatus === 'mixed') {
					nextStatus = 'on';
					nextValue = all;
				} else if (currentStatus === 'on') {
					nextStatus = 'off';
					nextValue = none;
				}

				onValueChange(nextValue, eventDetails);

				if (!eventDetails.isCanceled) {
					status = nextStatus;
				}
			},
		};
	};

	const getChildProps: UseCheckboxGroupParentReturnValue['getChildProps'] = (
		childValue: string,
	) => {
		const currentValue = value();
		return {
			checked: currentValue.includes(childValue),
			onCheckedChange(nextChecked, eventDetails) {
				const newValue = currentValue.slice();
				if (nextChecked) {
					newValue.push(childValue);
				} else {
					newValue.splice(newValue.indexOf(childValue), 1);
				}

				onValueChange(newValue, eventDetails);

				if (!eventDetails.isCanceled) {
					uncontrolledStateRef.current = newValue;
					status = 'mixed';
				}
			},
		};
	};

	return {
		getParentProps,
		getChildProps,
		registerChildId,
		disabledStatesRef,
	};
}

export interface UseCheckboxGroupParentParameters {
	allValues?: string[] | undefined;
	value: string[];
	onValueChange?:
		| ((
				value: string[],
				eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
		  ) => void)
		| undefined;
}

export interface UseCheckboxGroupParentReturnValue {
	disabledStatesRef: { current: Map<string, boolean> };
	/**
	 * Reports the `id` of the element a child checkbox exposes.
	 */
	registerChildId: (value: string, id: string) => () => void;
	getParentProps: () => {
		indeterminate: boolean;
		checked: boolean;
		'aria-controls': string | undefined;
		onCheckedChange: (
			checked: boolean,
			eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
		) => void;
	};
	getChildProps: (value: string) => {
		checked: boolean;
		onCheckedChange: (
			checked: boolean,
			eventDetails: BaseUIChangeEventDetails<BaseUIEventReasons['none']>,
		) => void;
	};
}
