<!--
	Ported from mui/base-ui packages/react/src/field/root/FieldRoot.tsx @ v1.9.0
	(`FieldRoot` and `FieldRootInner` in one part: the labelable provider is a hook here).
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { SetStateAction } from '../base/shims/react.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { setFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import {
		DEFAULT_VALIDITY_STATE,
		fieldValidityMapping,
	} from '../base/react/internals/field-constants/constants.js';
	import { useFieldsetRootContext } from '../base/react/fieldset/root/FieldsetRootContext.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableProvider } from '../base/react/internals/labelable-provider/LabelableProvider.svelte.js';
	import { useFieldValidation } from '../base/react/field/root/useFieldValidation.svelte.js';
	import { useFieldControlRegistration } from '../base/react/internals/field-register-control/useFieldControlRegistration.svelte.js';
	import type { FieldValidityData } from '../base/react/field/root/FieldRoot.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { FieldRootProps, FieldRootState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		validate: validateProp,
		validationDebounceTime = 0,
		validationMode: validationModeProp,
		name,
		disabled: disabledProp = false,
		invalid: invalidProp,
		dirty: dirtyProp,
		touched: touchedProp,
		actionsRef,
		children,
		...elementProps
	}: FieldRootProps = $props();

	const uid = $props.id();

	useLabelableProvider(uid);

	const form = useFormContext();
	const { submitCountRef } = form;

	const validationMode = $derived(validationModeProp ?? form.validationMode);

	const fieldset = useFieldsetRootContext(true);

	const validate = (value: unknown, formValues: Record<string, unknown>) =>
		(validateProp || (() => null))(value, formValues);

	const disabled = $derived(fieldset?.disabled || disabledProp);

	let touchedState = $state(false);
	let dirtyState = $state(false);
	let filled = $state(false);
	let focused = $state(false);
	const focusOwnerRef: { current: unknown } = { current: undefined };

	const dirty = $derived(dirtyProp ?? dirtyState);
	const touched = $derived(touchedProp ?? touchedState);

	const markedDirtyRef = { current: untrack(() => dirty) };
	const registeredFieldIdRef: { current: string | undefined } = { current: undefined };
	let registeredFieldName = $state<string>();
	const effectiveName = $derived(name ?? registeredFieldName);

	useIsoLayoutEffect(
		() => {
			if (dirtyProp !== undefined) {
				markedDirtyRef.current = dirtyProp;
			}
		},
		() => [dirtyProp],
	);

	function apply<T>(action: SetStateAction<T>, prev: T): T {
		return typeof action === 'function' ? (action as (prev: T) => T)(prev) : action;
	}

	function setDirty(value: SetStateAction<boolean>) {
		if (dirtyProp !== undefined) {
			return;
		}

		const next = apply(
			value,
			untrack(() => dirtyState),
		);
		if (next) {
			markedDirtyRef.current = true;
		}
		dirtyState = next;
	}

	function setTouched(value: SetStateAction<boolean>) {
		if (touchedProp !== undefined) {
			return;
		}
		touchedState = apply(
			value,
			untrack(() => touchedState),
		);
	}

	const shouldValidateOnChange = () =>
		validationMode === 'onChange' || (validationMode === 'onSubmit' && submitCountRef.current > 0);

	const formError = $derived(
		effectiveName && Object.hasOwn(form.errors, effectiveName) ? form.errors[effectiveName] : null,
	);
	const hasFormError = $derived(!!(Array.isArray(formError) ? formError.length : formError));
	const invalid = $derived(invalidProp === true || hasFormError);

	let validityData = $state.raw<FieldValidityData>({
		state: DEFAULT_VALIDITY_STATE,
		error: '',
		errors: [],
		value: null,
		initialValue: null,
	});

	function setValidityData(value: SetStateAction<FieldValidityData>) {
		validityData = apply(
			value,
			untrack(() => validityData),
		);
	}

	// App-controlled invalidity (the `invalid` prop and `<Form>` errors) keeps the field marked
	// invalid even while disabled. Only computed validity (native constraints and `validate`)
	// is suppressed when disabled, matching `:disabled` not participating in constraint validation.
	const valid = $derived(!invalid && (disabled ? null : validityData.state.valid));

	const rootState: FieldRootState = $derived({
		disabled,
		touched,
		dirty,
		valid,
		filled,
		focused,
	});

	const validation = useFieldValidation({
		setValidityData,
		validate,
		get validityData() {
			return validityData;
		},
		get validationDebounceTime() {
			return validationDebounceTime;
		},
		get invalid() {
			return invalid;
		},
		markedDirtyRef,
		get state() {
			return rootState;
		},
		shouldValidateOnChange,
		get validationMode() {
			return validationMode;
		},
		registeredFieldIdRef,
	});

	const [validateFieldControl, registerFieldControl] = useFieldControlRegistration({
		change: validation.change,
		commit: validation.commit,
		get invalid() {
			return invalid;
		},
		markedDirtyRef,
		get name() {
			return name;
		},
		setRegisteredFieldName(next) {
			registeredFieldName = next;
		},
		registeredFieldIdRef,
		setValidityData,
		get validityData() {
			return validityData;
		},
	});

	// `useImperativeHandle(actionsRef, …)`, which also clears the ref on unmount.
	$effect.pre(() => {
		const ref = actionsRef;
		if (!ref) {
			return undefined;
		}
		const actions = { validate: validateFieldControl };
		ref.current = actions;
		return () => {
			// A keyed replacement with an outro installs its actions before this cleanup runs.
			if (ref.current === actions) {
				ref.current = null;
			}
		};
	});

	setFieldRootContext({
		get invalid() {
			return invalid;
		},
		get name() {
			return effectiveName;
		},
		get validityData() {
			return validityData;
		},
		setValidityData,
		get disabled() {
			return disabled;
		},
		setTouched,
		setDirty,
		setFilled(value) {
			filled = apply(
				value,
				untrack(() => filled),
			);
		},
		setFocused(value) {
			focused = apply(
				value,
				untrack(() => focused),
			);
		},
		focusOwnerRef,
		get validationMode() {
			return validationMode;
		},
		shouldValidateOnChange,
		get state() {
			return rootState;
		},
		registerFieldControl,
		validation,
	});
</script>

<RenderElement
	tag="div"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	stateAttributesMapping={fieldValidityMapping}
	props={elementProps}
	{children}
/>
