<!--
	Ported from mui/base-ui packages/react/src/field/control/FieldControl.tsx @ v1.9.0
-->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldControlProps, FieldControlState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		name: nameProp,
		value = $bindable(),
		disabled: disabledProp = false,
		onValueChange,
		defaultValue,
		children,
		...elementProps
	}: FieldControlProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setTouched, setDirty, setFilled, validation } = field;
	const { clearErrors, elementRef: formElementRef, submitCountRef } = useFormContext();

	const disabled = $derived(Boolean(field.disabled || disabledProp));
	const name = $derived(field.name ?? nameProp ?? undefined);

	const state: FieldControlState = $derived({
		...field.state,
		disabled,
	});

	const labelable = useLabelableContext();

	const id = useLabelableId(() => ({ id: idProp ?? undefined }), uid);

	const isControlled = $derived(value !== undefined);
	// The DOM value is always a string, so dirty comparisons must serialize the controlled value.
	const serializedValue = $derived(value == null ? undefined : String(value));

	const getValueFromInput = () => validation.inputRef.current?.value;

	useRegisterFieldControl(validation.inputRef, () => ({
		id: id(),
		value: serializedValue,
		getFormValueOverride: getValueFromInput,
		enabled: !disabled,
		name: nameProp ?? undefined,
	}));

	useIsoLayoutEffect(
		() => {
			const currentValue = serializedValue ?? validation.inputRef.current?.value;
			if (currentValue !== undefined) {
				setFilled(currentValue !== '');
			}
		},
		() => [serializedValue, defaultValue],
	);

	useValueChanged(
		() => serializedValue,
		() => {
			if (serializedValue === undefined) {
				return;
			}

			clearErrors(name);
			setDirty(serializedValue !== (field.validityData.initialValue ?? ''));

			validation.change(serializedValue);
		},
	);

	const inputRef: { current: HTMLElement | null } = { current: null };
	const setFocused = useSetFieldFocused(() => disabled, inputRef);
	const enterValidationTimeout = useTimeout();

	function handleInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const inputValue = input.value;
		const details = createChangeEventDetails(REASONS.none, event);
		onValueChange?.(inputValue, details);

		// Controlled values sync from the `value` prop instead, so that a value the consumer
		// rejects or rewrites never reaches the field state.
		if (isControlled) {
			// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled control writes the new
			// value back to the parent's binding unless the change was canceled.
			if (!details.isCanceled) {
				value = inputValue;
			} else {
				// Svelte: the value did not change, so Svelte leaves the typed text in the input.
				// Put it back to the controlled value, as React's controlled input does.
				input.value = value == null ? '' : String(value);
			}
			return;
		}

		// `validation.change` reads `markedDirtyRef`, so update dirty before validating.
		setDirty(inputValue !== (field.validityData.initialValue ?? ''));
		setFilled(inputValue !== '');

		// Workaround for https://github.com/react/react/issues/9023
		if (!event.defaultPrevented && !details.isCanceled) {
			clearErrors(name);
			validation.change(inputValue);
		}
	}

	function handleBlur(event: FocusEvent) {
		setTouched(true);
		setFocused(false);

		if (field.validationMode === 'onBlur') {
			const inputValue = (event.currentTarget as HTMLInputElement).value;
			validation.commit(inputValue);

			if (isControlled) {
				const initialValue = field.validityData.initialValue;
				// Controlled blur handlers can normalize the value before this microtask runs.
				// A rewrite back to the initial value is a programmatic reset: the field looks
				// pristine, so committing it would only surface `valueMissing` noise.
				queueMicrotask(() => {
					const nextValue = validation.inputRef.current?.value;
					if (
						nextValue !== undefined &&
						nextValue !== inputValue &&
						nextValue !== (initialValue ?? '')
					) {
						validation.commit(nextValue);
					}
				});
			}
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		const target = event.currentTarget as HTMLInputElement;
		if (target.tagName === 'INPUT' && event.key === 'Enter') {
			setTouched(true);
			const currentValue = target.value;
			const form = target.form;
			if (form && form === formElementRef.current && !event.defaultPrevented) {
				const input = target;
				const submitCount = submitCountRef.current;

				// Implicit submission runs after keydown. Fall back unless Form handles it first.
				enterValidationTimeout.start(0, () => {
					if (submitCountRef.current === submitCount) {
						validation.commit(input.value);
					}
				});
			} else {
				validation.commit(currentValue);
			}
		}
	}

	const controlProps = $derived(
		mergeProps(
			{
				id: id(),
				disabled,
				name,
				'aria-labelledby': labelable.labelId,
				...(isControlled ? { value } : { defaultValue }),
				oninput: handleInput,
				onfocus() {
					setFocused(true);
				},
				onblur: handleBlur,
				onkeydown: handleKeyDown,
			},
			elementProps,
			(merged: Record<string | symbol, unknown>) => validation.getValidationProps(disabled, merged),
		),
	);
</script>

<RenderElement
	tag="input"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[inputRef, validation.inputRef]}
	stateAttributesMapping={fieldValidityMapping}
	props={controlProps}
	{children}
/>
