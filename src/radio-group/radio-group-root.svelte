<!--
	Ported from mui/base-ui packages/react/src/radio-group/RadioGroup.tsx @ v1.9.0
	Svelte: `inputRef` is a bindable element, so forwarding the representative input writes the
	prop. React's merged-ref bookkeeping for a changing `inputRef` callback has no counterpart.
-->
<script lang="ts" generics="Value">
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { contains } from '../base/utils/shadowDom.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { SHIFT } from '../base/react/internals/composite/composite.js';
	import CompositeRoot from '../base/react/internals/composite/root/CompositeRoot.svelte';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { isEligibleInput } from '../base/react/field/root/useFieldValidation.svelte.js';
	import { useFieldsetRootContext } from '../base/react/fieldset/root/FieldsetRootContext.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { setRadioGroupContext } from '../base/react/radio-group/RadioGroupContext.js';
	import type { ModifierKey } from '../base/react/internals/composite/composite.js';
	import type { RadioGroupChangeEventDetails, RadioGroupProps, RadioGroupState } from './types.js';

	const MODIFIER_KEYS: ModifierKey[] = [SHIFT];

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled: disabledProp,
		readOnly,
		required,
		onValueChange: onValueChangeProp,
		value: externalValue = $bindable(),
		defaultValue,
		form,
		name: nameProp,
		inputRef: inputRefProp = $bindable(),
		id: idProp,
		children,
		...elementProps
	}: RadioGroupProps<Value> = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setTouched: setFieldTouched, setFocused, validation, setDirty, setFilled } = field;
	const labelable = useLabelableContext();
	const { clearErrors, elementRef } = useFormContext();
	const fieldsetContext = useFieldsetRootContext(true);

	const disabled = $derived(field.disabled || disabledProp);
	const name = $derived(field.name ?? nameProp);
	const id = $derived(useBaseUiId(idProp ?? undefined, uid));

	const checkedValueState = useControlled<Value | undefined>({
		controlled: () => externalValue,
		default: () => defaultValue,
		name: 'RadioGroup',
		state: 'value',
	});
	const checkedValue = $derived(checkedValueState.value);
	let touched = $state(false);

	function setCheckedValue(value: Value, eventDetails: RadioGroupChangeEventDetails) {
		onValueChangeProp?.(value, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		checkedValueState.setValue(value);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled group writes the new value
		// back to the parent's binding.
		if (externalValue !== undefined) {
			externalValue = value;
		}
	}

	const getInputControl = validation.getInputControl;
	const controlRef = {
		get current() {
			return getInputControl();
		},
	};
	const groupInputRef: { current: HTMLInputElement | null } = { current: null };
	const firstEnabledInputRef: { current: HTMLInputElement | null } = { current: null };

	// Only forwards the public `inputRef` and tracks the current representative for that forwarding.
	// The registry (`validation.registeredInputs`) is authoritative for validation and form-value
	// projection, so the group must not write `validation.inputRef`: a stale, unmounted radio left
	// there would become the Field's fallback once the registry empties and keep blocking submission.
	function setInputRef(hiddenInput: HTMLInputElement | null) {
		if (groupInputRef.current === hiddenInput) {
			return;
		}

		groupInputRef.current = hiddenInput;
		inputRefProp = hiddenInput;
	}

	function registerInputRef(input: HTMLInputElement | null) {
		if (!input) {
			return undefined;
		}

		if (!input.disabled) {
			if (!firstEnabledInputRef.current) {
				firstEnabledInputRef.current = input;
			}

			const currentInput = groupInputRef.current;
			if (input.checked || currentInput == null || currentInput.disabled) {
				setInputRef(input);
			}
		}

		// Detach when this input unmounts while still forwarded, so consumers don't
		// keep holding a disconnected node. The input may have become the forwarded
		// one after attach (via the re-registration effect), so always return this.
		return () => {
			if (firstEnabledInputRef.current === input) {
				firstEnabledInputRef.current = null;
			}
			if (groupInputRef.current === input) {
				setInputRef(null);
			}
		};
	}

	function getFormValue() {
		const formElement = elementRef.current;
		if (!formElement) {
			return checkedValue ?? null;
		}

		for (const input of validation.registeredInputs.keys()) {
			if (input.checked && isEligibleInput(input, formElement)) {
				return checkedValue ?? null;
			}
		}

		return null;
	}

	useRegisterFieldControl(controlRef, () => ({
		id,
		value: checkedValue ?? null,
		getFormValueOverride: getFormValue,
		enabled: !disabled,
		name: nameProp,
	}));

	useValueChanged(
		() => checkedValue,
		() => {
			clearErrors(name);

			setDirty(checkedValue !== field.validityData.initialValue);
			setFilled(checkedValue != null);

			validation.change(checkedValue);

			const fallbackInput = firstEnabledInputRef.current;
			if (checkedValue == null && fallbackInput && !fallbackInput.disabled) {
				setInputRef(fallbackInput);
			}
		},
	);

	const ariaLabelledby = $derived(labelable.labelId ?? fieldsetContext?.legendId);

	const groupState: RadioGroupState = $derived({
		...field.state,
		disabled: disabled ?? false,
		required: required ?? false,
		readOnly: readOnly ?? false,
	});

	setRadioGroupContext<Value>({
		get checkedValue() {
			return checkedValue;
		},
		get disabled() {
			return disabled;
		},
		get form() {
			return form;
		},
		validation,
		get name() {
			return name;
		},
		get readOnly() {
			return readOnly;
		},
		registerInputRef,
		get required() {
			return required;
		},
		setCheckedValue,
		setTouched(value: boolean) {
			touched = value;
		},
		get touched() {
			return touched;
		},
	});

	const defaultProps = $derived({
		id: idProp,
		role: 'radiogroup',
		'aria-required': required || undefined,
		'aria-disabled': disabled || undefined,
		'aria-readonly': readOnly || undefined,
		'aria-labelledby': ariaLabelledby,
		// Svelte: React's `onBlur` bubbles (it listens to `focusout`); a DOM `blur` does not.
		onfocusout(event: FocusEvent) {
			if (!contains(event.currentTarget as Element, event.relatedTarget as Element | null)) {
				touched = false;
				setFieldTouched(true);
				setFocused(false);

				if (field.validationMode === 'onBlur') {
					validation.commit(checkedValue);
				}
			}
		},
		onkeydowncapture(event: KeyboardEvent) {
			if (event.key.startsWith('Arrow')) {
				touched = true;
			}
		},
	});
</script>

<CompositeRoot
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	props={[
		defaultProps,
		elementProps,
		(props: Record<string, any>) => validation.getValidationProps(disabled ?? false, props),
	]}
	stateAttributesMapping={fieldValidityMapping}
	enableHomeAndEndKeys={false}
	modifierKeys={MODIFIER_KEYS}
	{children}
/>
