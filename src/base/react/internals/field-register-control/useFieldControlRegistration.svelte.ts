// Ported from mui/base-ui packages/react/src/internals/field-register-control/useFieldControlRegistration.ts @ v1.9.0
// Svelte: `params` is read lazily, so its reactive fields can be getters. Call during component init.
import { untrack } from 'svelte';
import type { Dispatch, SetStateAction } from '../../../shims/react.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import { getCombinedFieldValidityData } from '../../field/utils/getCombinedFieldValidityData.js';
import { useFormContext } from '../form-context/FormContext.js';
import type { FieldValidityData } from '../../field/root/FieldRoot.js';

export interface FieldControlRegistration {
	controlRef: { current: HTMLElement | null };
	id: string | undefined;
	name?: string | undefined;
	getValue?: (() => unknown) | undefined;
	value: unknown;
}

export function useFieldControlRegistration(params: UseFieldControlRegistrationParameters) {
	const {
		change,
		commit,
		markedDirtyRef,
		setRegisteredFieldName,
		registeredFieldIdRef,
		setValidityData,
	} = params;

	const { formRef } = useFormContext();

	let activeFieldControlSource: symbol | null = null;
	let registration: FieldControlRegistration | null = null;
	let initialValueCaptured = false;
	// PORT: the entry this registration last wrote. A keyed Field swap with an outro mounts the new
	// Field before the old one is destroyed (React destroys first), so a delete only removes an entry
	// this registration still owns.
	let ownedEntry: unknown = null;

	function setEntry(id: string, entry: Parameters<typeof formRef.current.fields.set>[1]) {
		ownedEntry = entry;
		formRef.current.fields.set(id, entry);
	}

	function deleteEntry(fields: typeof formRef.current.fields, id: string) {
		if (fields.get(id) === ownedEntry) {
			fields.delete(id);
		}
	}

	function getValueForForm() {
		const current = registration;
		if (!current) {
			return undefined;
		}

		if (current.getValue) {
			return current.getValue();
		}

		return current.value;
	}

	function getRegistrationValue(current: FieldControlRegistration) {
		return current.value === undefined ? getValueForForm() : current.value;
	}

	function validate() {
		const current = registration;
		markedDirtyRef.current = true;

		if (!current) {
			commit(untrack(() => params.validityData.value));
			return;
		}

		commit(getRegistrationValue(current));
	}

	function refreshRegistration() {
		const current = registration;
		if (!current || !current.id) {
			return;
		}

		const { name, validityData, invalid } = untrack(() => ({
			name: params.name,
			validityData: params.validityData,
			invalid: params.invalid,
		}));

		setEntry(current.id, {
			getValue: getValueForForm,
			name: name ?? current.name,
			controlRef: current.controlRef,
			validityData: getCombinedFieldValidityData(validityData, invalid),
			validate,
		});
	}

	function deleteRegistration(id = registration?.id) {
		if (id) {
			deleteEntry(formRef.current.fields, id);
		}
	}

	// The baseline belongs to the field, not to a control instance: registration re-runs on every
	// value change, and a control that unmounts and remounts (or is swapped for another one) comes
	// back as a brand new registration. Capturing more than once would turn whichever value the
	// control happens to hold at that point into the initial value, so a modified field would read
	// pristine and its real initial value would read dirty. Consumers that want a fresh baseline
	// remount or key `<Field.Root>` itself.
	function captureInitialValue(current: FieldControlRegistration) {
		if (initialValueCaptured) {
			return;
		}

		initialValueCaptured = true;
		const initialValue = getRegistrationValue(current);

		setValidityData((prev) =>
			prev.initialValue === initialValue ? prev : { ...prev, initialValue },
		);
	}

	useIsoLayoutEffect(
		() => {
			const current = registration;
			if (!current || !current.id) {
				return;
			}

			const { name, validityData, invalid } = params;

			setRegisteredFieldName(name ? undefined : current.name);

			setEntry(current.id, {
				getValue: getValueForForm,
				name: name ?? current.name,
				controlRef: current.controlRef,
				validityData: getCombinedFieldValidityData(validityData, invalid),
				validate,
			});
		},
		() => [params.invalid, params.name, params.validityData],
	);

	useIsoLayoutEffect(
		() => {
			const fields = formRef.current.fields;

			return () => {
				const id = registration?.id;
				if (id) {
					deleteEntry(fields, id);
				}
			};
		},
		() => [],
	);

	function register(source: symbol, next: FieldControlRegistration | undefined) {
		const name = untrack(() => params.name);

		if (!next) {
			if (activeFieldControlSource === source) {
				activeFieldControlSource = null;
				change(undefined, true);
				deleteRegistration();
				registration = null;
				setRegisteredFieldName(undefined);
				registeredFieldIdRef.current = undefined;
			}
			return;
		}

		const previousId = registration?.id;
		const previousSource = activeFieldControlSource;

		// Drop work owned by a replaced control, but not on first registration.
		if (previousSource && previousSource !== source) {
			change(undefined, true);
		}

		activeFieldControlSource = source;
		registration = next;
		if (!name) {
			setRegisteredFieldName(next.name);
		}
		registeredFieldIdRef.current = next.id;

		if (previousId && previousId !== next.id) {
			deleteRegistration(previousId);
		}

		captureInitialValue(next);
		refreshRegistration();
	}

	return [validate, register] as const;
}

export interface UseFieldControlRegistrationParameters {
	change: (value: unknown, cancelPending?: boolean) => void;
	commit: (value: unknown) => void;
	readonly invalid: boolean;
	markedDirtyRef: { current: boolean };
	readonly name: string | undefined;
	setRegisteredFieldName: (name: string | undefined) => void;
	registeredFieldIdRef: { current: string | undefined };
	setValidityData: Dispatch<SetStateAction<FieldValidityData>>;
	readonly validityData: FieldValidityData;
}
