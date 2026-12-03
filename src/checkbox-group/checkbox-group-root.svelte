<!--
	Ported from mui/base-ui packages/react/src/checkbox-group/CheckboxGroup.tsx @ v1.9.0
-->
<script lang="ts">
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { EMPTY_ARRAY } from '../base/utils/empty.js';
	import { areArraysEqual } from '../base/utils/areArraysEqual.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { setCheckboxGroupContext } from '../base/react/checkbox-group/CheckboxGroupContext.js';
	import { isEligibleInput } from '../base/react/field/root/useFieldValidation.svelte.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useCheckboxGroupParent } from '../base/react/checkbox-group/useCheckboxGroupParent.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		CheckboxGroupChangeEventDetails,
		CheckboxGroupProps,
		CheckboxGroupState,
	} from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		allValues,
		defaultValue: defaultValueProp,
		disabled: disabledProp = false,
		id: idProp,
		onValueChange,
		value: externalValue = $bindable(),
		children,
		...elementProps
	}: CheckboxGroupProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { validation, setFilled, setDirty } = field;
	const labelable = useLabelableContext();
	const { clearErrors, elementRef } = useFormContext();

	const disabled = $derived(Boolean(field.disabled || disabledProp));

	const valueState = useControlled<string[]>({
		controlled: () => externalValue,
		default: () => defaultValueProp ?? EMPTY_ARRAY,
		name: 'CheckboxGroup',
		state: 'value',
	});
	const value = $derived(valueState.value);

	function setValue(v: string[], eventDetails: CheckboxGroupChangeEventDetails) {
		onValueChange?.(v, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		valueState.setValue(v);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled group writes the new value
		// back to the parent's binding.
		if (externalValue !== undefined) {
			externalValue = v;
		}
	}

	const parent = useCheckboxGroupParent(() => ({
		allValues,
		value,
		onValueChange: setValue,
	}));

	// The group is the field's control and takes its name from `aria-labelledby`, so `Field.Label`
	// must not point `htmlFor` at one arbitrary checkbox inside the group.
	useLabelableId(() => ({ id: null }), `${uid}-control`);

	const id = $derived(useBaseUiId(idProp ?? undefined, uid));
	const getInputControl = validation.getInputControl;

	const controlRef = {
		get current() {
			return getInputControl();
		},
	};

	function getFormValue() {
		const formElement = elementRef.current;
		if (!formElement) {
			return value;
		}

		const successfulValues = new Set<string>();
		for (const [input, registration] of validation.registeredInputs) {
			if (
				registration.value !== undefined &&
				input.checked &&
				isEligibleInput(input, formElement)
			) {
				successfulValues.add(registration.value);
			}
		}

		return value.filter((inputValue) => successfulValues.has(inputValue));
	}

	useRegisterFieldControl(controlRef, () => ({
		id,
		value,
		getFormValueOverride: getFormValue,
		enabled: !!field.name && !disabled,
		name: field.name,
	}));

	useIsoLayoutEffect(
		() => {
			setFilled(value.length > 0);
		},
		() => [value, setFilled],
	);

	useValueChanged(
		() => value,
		() => {
			if (field.name) {
				clearErrors(field.name);
			}

			const initialValue = Array.isArray(field.validityData.initialValue)
				? (field.validityData.initialValue as readonly string[])
				: EMPTY_ARRAY;

			setDirty(!areArraysEqual(value, initialValue));

			validation.change(value);
		},
	);

	const groupState: CheckboxGroupState = $derived({
		...field.state,
		disabled,
	});

	setCheckboxGroupContext({
		get allValues() {
			return allValues;
		},
		get value() {
			return value;
		},
		setValue,
		parent,
		get disabled() {
			return disabled;
		},
		validation,
		registerControlId: labelable.registerControlId,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={groupState}
	bind:ref
	stateAttributesMapping={fieldValidityMapping}
	props={mergeProps(
		{
			id: idProp,
			role: 'group',
			'aria-labelledby': labelable.labelId,
		},
		elementProps,
		labelable.getDescriptionProps,
	)}
	{children}
/>
