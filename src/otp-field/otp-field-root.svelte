<!--
	Ported from mui/base-ui packages/react/src/otp-field/root/OTPFieldRoot.tsx @ v1.9.0
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useValueAsRef } from '../base/utils/useValueAsRef.svelte.js';
	import { visuallyHidden, visuallyHiddenInput } from '../base/utils/visuallyHidden.js';
	import { warn } from '../base/utils/warn.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { contains } from '../base/react/floating-ui-react/utils/element.js';
	import CompositeList from '../base/react/internals/composite/list/CompositeList.svelte';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useAriaLabelledBy } from '../base/react/internals/labelable-provider/useAriaLabelledBy.svelte.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import {
		createChangeEventDetails,
		createGenericEventDetails,
	} from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { setOTPFieldRootContext } from '../base/react/otp-field/root/OTPFieldRootContext.js';
	import { rootStateAttributesMapping } from '../base/react/otp-field/utils/stateAttributesMapping.js';
	import {
		getOTPValidationConfig,
		normalizeOTPValue,
		normalizeOTPValueWithDetails,
	} from '../base/react/otp-field/utils/otp.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type {
		OTPFieldRootChangeEventDetails,
		OTPFieldRootCompleteEventDetails,
		OTPFieldRootInvalidEventDetails,
		OTPFieldRootProps,
		OTPFieldRootState,
	} from './types.js';

	/**
	 * Groups all OTP field parts and manages their state.
	 * Renders a `<div>` element.
	 *
	 * Documentation: [Base UI OTP Field](https://base-ui.com/react/components/otp-field)
	 */
	let {
		'aria-describedby': ariaDescribedByProp,
		'aria-labelledby': ariaLabelledByProp,
		id: idProp,
		autoComplete = 'one-time-code',
		defaultValue = '',
		value: valueProp = $bindable(),
		onValueChange,
		onValueComplete: onValueCompleteProp,
		form,
		length,
		autoSubmit = false,
		mask = false,
		inputMode: inputModeProp,
		validationType = 'numeric',
		normalizeValue,
		disabled: disabledProp = false,
		readOnly = false,
		required = false,
		name: nameProp,
		onValueInvalid,
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: OTPFieldRootProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setDirty, setFilled, setTouched, validation } = field;
	const setFieldFocused = field.setFocused;
	const { clearErrors } = useFormContext();
	const labelable = useLabelableContext();

	const disabled = $derived(Boolean(field.disabled || disabledProp));
	const name = $derived(field.name ?? nameProp);

	const valueState = useControlled<string>({
		controlled: () => valueProp,
		default: () => defaultValue,
		name: 'OTPField',
		state: 'value',
	});

	const rootRef: { current: HTMLElement | null } = { current: null };
	const inputRefs: { current: Array<HTMLElement | null> } = { current: [] };
	const pendingFocusRef: { current: { index: number; value: string } | null } = { current: null };
	const pendingCompleteValueRef: {
		current: { value: string; eventDetails: OTPFieldRootCompleteEventDetails } | null;
	} = { current: null };
	const firstInputRef = {
		get current() {
			return (inputRefs.current[0] as HTMLInputElement | null | undefined) ?? null;
		},
	};

	const id = useLabelableId(() => ({ id: idProp }), uid);
	const ariaLabelledBy = useAriaLabelledBy(
		() => ({
			explicitAriaLabelledBy: ariaLabelledByProp ?? undefined,
			labelId: labelable.labelId,
			enableFallback: true,
		}),
		firstInputRef,
		() => id(),
		`${uid}-labelledby`,
	);
	const inputAriaLabelledBy = $derived(ariaLabelledByProp == null ? ariaLabelledBy() : undefined);
	const ariaDescribedBy = $derived(
		mergeAriaIds(
			ariaDescribedByProp ?? undefined,
			labelable.getDescriptionProps({})['aria-describedby'] as string | undefined,
		),
	);
	const validationConfig = $derived(getOTPValidationConfig(validationType));
	const pattern = $derived(validationConfig?.slotPattern);
	const hiddenInputPattern = $derived(validationConfig?.getRootPattern(length));
	const inputMode = $derived(inputModeProp ?? validationConfig?.inputMode);
	const hasValidLength = $derived(Number.isInteger(length) && length > 0);

	const value = $derived(
		normalizeOTPValue(valueState.value, length, validationType, normalizeValue),
	);
	const valueRef = useValueAsRef(() => value);
	const filled = $derived(value !== '');

	let inputCount = $state(0);
	let focusedIndex = $state(untrack(() => Math.min(value.length, length - 1)));
	let focused = $state(false);

	const activeIndex = $derived(
		focused ? Math.min(focusedIndex, Math.max(length - 1, 0)) : Math.min(value.length, length - 1),
	);

	useIsoLayoutEffect(
		() => {
			setFilled(filled);
		},
		() => [filled, setFilled],
	);

	if (process.env.NODE_ENV !== 'production') {
		$effect(() => {
			if (!Number.isInteger(length) || length <= 0 || inputCount === 0 || inputCount === length) {
				return;
			}

			const message =
				'<OTPField.Root> `length` must match the number of rendered ' +
				`<OTPField.Input /> parts. Received \`length={${length}}\` but rendered ` +
				`${inputCount} input${inputCount === 1 ? '' : 's'}.`;
			warn(message);
		});

		$effect(() => {
			if (Number.isInteger(length) && length > 0) {
				return;
			}

			warn(
				`<OTPField.Root> \`length\` must be a positive integer. Received \`length={${String(length)}}\`.`,
			);
		});
	}

	useRegisterFieldControl(firstInputRef, () => ({
		id: id(),
		value,
		enabled: !disabled,
		name: nameProp,
	}));

	function focusInput(index: number) {
		const targetIndex = Math.min(Math.max(index, 0), Math.max(inputRefs.current.length - 1, 0));
		const target = inputRefs.current[targetIndex] as HTMLInputElement | null | undefined;
		target?.focus();
		target?.select();
	}

	function queueFocusInput(index: number, nextValue: string) {
		pendingFocusRef.current = { index, value: nextValue };
	}

	function requestSubmit() {
		// The hidden validation input only renders for a valid `length`, but the slots always do,
		// so fall back to the owning form of the first slot.
		let formElement =
			(validation.inputRef.current as HTMLInputElement | null)?.form ??
			firstInputRef.current?.form ??
			null;

		if (form) {
			const associatedElement = ownerDocument(rootRef.current).getElementById(form);
			if (associatedElement?.tagName === 'FORM') {
				formElement = associatedElement as HTMLFormElement;
			}
		}

		if (formElement && typeof formElement.requestSubmit === 'function') {
			formElement.requestSubmit();
		}
	}

	function completeValue(completedValue: string, eventDetails: OTPFieldRootCompleteEventDetails) {
		onValueCompleteProp?.(completedValue, eventDetails);

		if (autoSubmit) {
			requestSubmit();
		}
	}

	useValueChanged(
		() => value,
		() => {
			clearErrors(name);
			setDirty(value !== field.validityData.initialValue);

			validation.change(value);

			const pendingFocus = pendingFocusRef.current;

			if (pendingFocus != null) {
				pendingFocusRef.current = null;

				if (pendingFocus.value === value) {
					focusInput(pendingFocus.index);
				}
			}

			const pendingCompleteValue = pendingCompleteValueRef.current;

			if (pendingCompleteValue != null) {
				pendingCompleteValueRef.current = null;

				if (pendingCompleteValue.value === value) {
					completeValue(value, pendingCompleteValue.eventDetails);
				}
			}
		},
	);

	function setValue(nextValue: string, details: OTPFieldRootChangeEventDetails) {
		const normalizedValue = normalizeOTPValue(nextValue, length, validationType, normalizeValue);
		const canComplete =
			details.reason === REASONS.inputChange || details.reason === REASONS.inputPaste;
		const completeEventDetails =
			canComplete &&
			normalizedValue.length === length &&
			(valueRef.current.length !== length || details.reason === REASONS.inputPaste)
				? createGenericEventDetails(details.reason, details.event)
				: null;

		if (normalizedValue === valueRef.current) {
			if (completeEventDetails != null) {
				completeValue(normalizedValue, completeEventDetails);
			}

			return null;
		}

		onValueChange?.(normalizedValue, details);

		if (details.isCanceled) {
			return null;
		}

		valueState.setValue(normalizedValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled field writes the new value
		// back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = normalizedValue;
		}
		// Svelte: the mirror updates in an effect, so keep it current for handlers that run before
		// the next flush.
		valueRef.current = normalizedValue;
		if (completeEventDetails != null) {
			pendingCompleteValueRef.current = {
				value: normalizedValue,
				eventDetails: completeEventDetails,
			};
		} else if (normalizedValue.length !== length) {
			pendingCompleteValueRef.current = null;
		}

		return normalizedValue;
	}

	function reportValueInvalid(invalidValue: string, details: OTPFieldRootInvalidEventDetails) {
		onValueInvalid?.(invalidValue, details);
	}

	function handleInputFocus(index: number, event: FocusEvent) {
		if (index > valueRef.current.length) {
			focusInput(Math.min(valueRef.current.length, length - 1));
			return;
		}

		focusedIndex = index;
		(event.currentTarget as HTMLInputElement).select();
	}

	function handleInputBlur(event: FocusEvent) {
		if (contains(rootRef.current, event.relatedTarget as Element | null)) {
			return;
		}

		setTouched(true);
		focused = false;
		setFieldFocused(false);

		if (field.validationMode === 'onBlur') {
			validation.commit(valueRef.current);
		}
	}

	function getInputId(index: number) {
		const currentId = id();
		if (currentId == null) {
			return undefined;
		}

		return index === 0 ? currentId : `${currentId}-${index + 1}`;
	}

	const rootState: OTPFieldRootState = $derived({
		...field.state,
		complete: value.length === length,
		disabled,
		filled,
		focused,
		length,
		readOnly,
		required,
		value,
	});

	setOTPFieldRootContext({
		get autoComplete() {
			return autoComplete;
		},
		get activeIndex() {
			return activeIndex;
		},
		get disabled() {
			return disabled;
		},
		get form() {
			return form;
		},
		focusInput,
		queueFocusInput,
		getInputId,
		handleInputBlur,
		handleInputFocus,
		get inputMode() {
			return inputMode;
		},
		get inputAriaLabelledBy() {
			return inputAriaLabelledBy;
		},
		get invalid() {
			return field.invalid;
		},
		get length() {
			return length;
		},
		get mask() {
			return mask;
		},
		get pattern() {
			return pattern;
		},
		reportValueInvalid,
		get readOnly() {
			return readOnly;
		},
		get required() {
			return required;
		},
		get normalizeValue() {
			return normalizeValue;
		},
		setValue,
		setFocused(next: boolean) {
			focused = next;
		},
		get state() {
			return rootState;
		},
		get validationType() {
			return validationType;
		},
		get value() {
			return value;
		},
	});

	const rootProps = $derived(
		mergeProps(
			{
				role: 'group',
				'aria-describedby': ariaDescribedBy,
				'aria-labelledby': ariaLabelledBy(),
			},
			elementProps,
		),
	);

	const hiddenInputProps = $derived(
		validation.getValidationProps(disabled, {
			onfocus() {
				focusInput(0);
			},
			// Svelte: React's `onChange` on an input is the DOM `input` event.
			oninput(event: Event) {
				const input = event.currentTarget as HTMLInputElement;
				try {
					if (event.defaultPrevented || disabled || readOnly) {
						return;
					}

					const rawValue = input.value;
					const [normalizedValue, didRejectCharacters] = normalizeOTPValueWithDetails(
						rawValue,
						length,
						validationType,
						normalizeValue,
					);

					if (didRejectCharacters) {
						reportValueInvalid(rawValue, createGenericEventDetails(REASONS.inputChange, event));
					}

					const committedValue = setValue(
						normalizedValue,
						createChangeEventDetails(REASONS.inputChange, event),
					);

					if (committedValue != null && committedValue !== '') {
						queueFocusInput(committedValue.length - 1, committedValue);
					}
				} finally {
					// Svelte: put the text back when the state did not take it, as React's controlled
					// input does.
					if (input.value !== value) {
						input.value = value;
					}
				}
			},
		}),
	);

	function attachHiddenInput(node: HTMLInputElement) {
		validation.inputRef.current = node;
		return () => {
			if (validation.inputRef.current === node) {
				validation.inputRef.current = null;
			}
		};
	}

	function handleMapChange(map: Map<Element, unknown>) {
		inputCount = map.size;
	}

	function mergeAriaIds(...values: Array<string | undefined>) {
		const ids = values.flatMap((item) => item?.split(/\s+/).filter(Boolean) ?? []);
		return ids.length > 0 ? Array.from(new Set(ids)).join(' ') : undefined;
	}
</script>

<CompositeList elementsRef={inputRefs} onMapChange={handleMapChange}>
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		refs={[rootRef]}
		stateAttributesMapping={rootStateAttributesMapping}
		props={rootProps}
		{children}
	/>
	{#if hasValidLength}
		<input
			{...hiddenInputProps}
			{@attach attachHiddenInput}
			type="text"
			id={id() && name == null ? `${id()}-hidden-input` : undefined}
			{form}
			{name}
			{value}
			autocomplete={autoComplete}
			inputmode={inputMode}
			minlength={length}
			maxlength={length}
			pattern={hiddenInputPattern}
			{disabled}
			readonly={readOnly}
			{required}
			aria-hidden="true"
			tabindex={-1}
			style={styleToString(name ? visuallyHiddenInput : visuallyHidden)}
		/>
	{/if}
</CompositeList>
