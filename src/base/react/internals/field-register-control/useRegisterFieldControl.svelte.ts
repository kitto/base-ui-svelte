// Ported from mui/base-ui packages/react/src/internals/field-register-control/useRegisterFieldControl.ts @ v1.9.0
// Svelte: the changing inputs come through one getter. Call during component init.
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { useFieldRootContext } from '../field-root-context/FieldRootContext.svelte.js';
import type { FieldControlRegistration } from './useFieldControlRegistration.svelte.js';

export function useRegisterFieldControl(
	controlRef: FieldControlRegistration['controlRef'],
	params: () => {
		id: FieldControlRegistration['id'];
		value: FieldControlRegistration['value'];
		getFormValueOverride?: FieldControlRegistration['getValue'];
		enabled?: boolean;
		name?: FieldControlRegistration['name'];
	},
) {
	const { registerFieldControl } = useFieldRootContext();
	const source = Symbol();

	// Re-register without unregistering first: re-registration with the same id updates the
	// form's fields Map entry in place, while a delete + re-add would move the field to the
	// end of the Map every time its value changes.
	const current = $derived(params());
	useIsoLayoutEffect(
		() => {
			const { id, value, getFormValueOverride, enabled = true, name } = current;

			if (!enabled) {
				registerFieldControl(source, undefined);
				return;
			}

			const registration: FieldControlRegistration = {
				controlRef,
				getValue: getFormValueOverride,
				id,
				name,
				value,
			};

			registerFieldControl(source, registration);
		},
		() => [
			current.enabled ?? true,
			current.getFormValueOverride,
			current.id,
			current.name,
			current.value,
		],
	);

	useIsoLayoutEffect(
		() => () => {
			registerFieldControl(source, undefined);
		},
		() => [],
	);
}
