// Svelte port of packages/utils/src/useControlled.ts @ v1.9.0
// Props come through getters. The result is getter-backed: read `value`, call `setValue`.
// Call during component init.
import { untrack } from 'svelte';
import { error } from './error.js';

export interface UseControlledProps<T = unknown> {
	/**
	 * Holds the component value when it's controlled.
	 */
	controlled: () => T | undefined;
	/**
	 * The default value when uncontrolled, and the fallback if a controlled value later becomes `undefined`.
	 */
	default: () => T;
	/**
	 * The component name displayed in warnings.
	 */
	name: string;
	/**
	 * The name of the state variable displayed in warnings.
	 */
	state?: string | undefined;
}

export interface UseControlledReturn<T> {
	readonly value: T;
	setValue(newValue: T | ((previous: T) => T)): void;
}

export function useControlled<T = unknown>({
	controlled,
	default: defaultProp,
	name,
	state = 'value',
}: UseControlledProps<T>): UseControlledReturn<T> {
	// isControlled should never change.
	const isControlled = untrack(controlled) !== undefined;
	let valueState = $state.raw(untrack(defaultProp));

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (isControlled !== (controlled() !== undefined)) {
				error(
					[
						`A component is changing the ${
							isControlled ? '' : 'un'
						}controlled ${state} state of ${name} to be ${isControlled ? 'un' : ''}controlled.`,
						'Elements should not switch from uncontrolled to controlled (or vice versa).',
						`Decide between using a controlled or uncontrolled ${name} ` +
							'element for the lifetime of the component.',
						"The nature of the state is determined during the first render. It's considered controlled if the value is not `undefined`.",
						'More info: https://fb.me/react-controlled-components',
					].join('\n'),
				);
			}
		});
	}

	return {
		get value() {
			const controlledValue = controlled();
			// Keep the initial mode, but use the initial default if a controlled value disappears.
			return isControlled && controlledValue !== undefined ? controlledValue : valueState;
		},
		setValue(newValue) {
			if (!isControlled) {
				valueState =
					typeof newValue === 'function' ? (newValue as (previous: T) => T)(valueState) : newValue;
			}
		},
	};
}
