<!-- Ported from mui/base-ui packages/react/src/switch/root/SwitchRoot.tsx @ v1.9.0 -->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { visuallyHidden, visuallyHiddenInput } from '../base/utils/visuallyHidden.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { setSwitchRootContext } from '../base/react/switch/root/SwitchRootContext.js';
	import { stateAttributesMapping } from '../base/react/switch/stateAttributesMapping.js';
	import { dispatchClickWithModifiers } from '../base/react/utils/dispatchClickWithModifiers.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useAriaLabelledBy } from '../base/react/internals/labelable-provider/useAriaLabelledBy.svelte.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import type { SwitchRootProps, SwitchRootState } from './types.js';

	/**
	 * Represents the switch itself.
	 * Renders a `<span>` element and a hidden `<input>` beside.
	 *
	 * Documentation: [Base UI Switch](https://base-ui.com/react/components/switch)
	 */
	let {
		checked: checkedProp = $bindable(),
		class: className,
		defaultChecked,
		'aria-labelledby': ariaLabelledByProp,
		form,
		id: idProp,
		inputRef: inputRefProp = $bindable(),
		name: nameProp,
		nativeButton = false,
		onCheckedChange,
		readOnly = false,
		required = false,
		disabled: disabledProp = false,
		render,
		uncheckedValue,
		value,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SwitchRootProps = $props();

	const uid = $props.id();

	const { clearErrors } = useFormContext();
	const field = useFieldRootContext();
	const { setTouched, setDirty, setFilled } = field;
	const labelable = useLabelableContext();

	const disabled = $derived(Boolean(field.disabled || disabledProp));
	const name = $derived(field.name ?? nameProp);

	const inputRef: { current: HTMLInputElement | null } = { current: null };

	const switchRef: { current: HTMLElement | null } = { current: null };
	const setFocused = useSetFieldFocused(() => disabled, switchRef);

	const id = useBaseUiId(undefined, uid);

	const controlId = useLabelableId(() => ({ id: idProp }), `${uid}-input`);
	const hiddenInputId = $derived(nativeButton ? undefined : controlId());

	const checkedState = useControlled({
		controlled: () => checkedProp,
		default: () => Boolean(defaultChecked),
		name: 'Switch',
		state: 'checked',
	});
	const checked = $derived(checkedState.value);

	useRegisterFieldControl(switchRef, () => ({
		id,
		value: checked,
		enabled: !disabled,
		name: nameProp,
	}));

	useIsoLayoutEffect(
		() => {
			setFilled(checked);
		},
		() => [checked, setFilled],
	);

	useValueChanged(
		() => checked,
		() => {
			clearErrors(name);
			setDirty(checked !== field.validityData.initialValue);

			field.validation.change(checked);
		},
	);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));
	const ariaLabelledBy = useAriaLabelledBy(
		() => ({
			explicitAriaLabelledBy: ariaLabelledByProp ?? undefined,
			labelId: labelable.labelId,
			enableFallback: !nativeButton,
			ariaLabel: (elementProps['aria-label'] as string | null | undefined) ?? undefined,
		}),
		inputRef,
		() => hiddenInputId,
	);

	const rootProps = $derived({
		id: nativeButton ? controlId() : id,
		role: 'switch',
		'aria-checked': checked,
		'aria-readonly': readOnly || undefined,
		'aria-required': required || undefined,
		'aria-labelledby': ariaLabelledBy(),
		onfocus() {
			setFocused(true);
		},
		onblur() {
			const element = inputRef.current;
			if (!element || disabled) {
				return;
			}

			setTouched(true);
			setFocused(false);

			if (field.validationMode === 'onBlur') {
				field.validation.commit(element.checked);
			}
		},
		onclick(event: MouseEvent) {
			if (readOnly || disabled) {
				return;
			}

			event.preventDefault();

			const input = inputRef.current;
			if (!input) {
				return;
			}

			dispatchClickWithModifiers(input, event);
		},
	});

	function handleInputChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;

		// Svelte leaves a native toggle alone when the state it renders does not change, so put the
		// DOM back in step with the state once the change is handled, as React's controlled input does.
		try {
			if (event.defaultPrevented) {
				return;
			}

			if (readOnly) {
				event.preventDefault();
				return;
			}

			const nextChecked = input.checked;
			const eventDetails = createChangeEventDetails(REASONS.none, event);

			onCheckedChange?.(nextChecked, eventDetails);

			if (eventDetails.isCanceled) {
				return;
			}

			checkedState.setValue(nextChecked);
			// DIVERGENCE: `checked` is bindable (PORTING.md), so a controlled switch writes the new
			// value back to the parent's binding.
			if (checkedProp !== undefined) {
				checkedProp = nextChecked;
			}
		} finally {
			input.checked = checked;
		}
	}

	const inputProps: HTMLInputAttributes = $derived(
		mergeProps(
			field.validation.getValidationProps(disabled),
			{
				checked,
				disabled,
				form,
				id: hiddenInputId,
				name,
				required,
				style: styleToString(name ? visuallyHiddenInput : visuallyHidden),
				tabindex: -1,
				type: 'checkbox',
				'aria-hidden': true,
				onclick(event: MouseEvent) {
					// The click dispatched from the root's `onClick` is an implementation detail
					// and must not reach ancestors, which already receive the original click.
					event.stopPropagation();
					// Svelte: React fires a checkbox's `onChange` from this click, so the change runs
					// here and its details carry the click, with its modifier keys.
					handleInputChange(event);
				},
				onfocus() {
					switchRef.current?.focus();
				},
			},
			value !== undefined ? { value } : EMPTY_OBJECT,
		) as HTMLInputAttributes,
	);

	const state: SwitchRootState = $derived({
		...field.state,
		checked,
		disabled,
		readOnly,
		required,
	});

	setSwitchRootContext({
		get disabled() {
			return state.disabled;
		},
		get touched() {
			return state.touched;
		},
		get dirty() {
			return state.dirty;
		},
		get valid() {
			return state.valid;
		},
		get filled() {
			return state.filled;
		},
		get focused() {
			return state.focused;
		},
		get checked() {
			return state.checked;
		},
		get readOnly() {
			return state.readOnly;
		},
		get required() {
			return state.required;
		},
	});

	function attachInput(node: HTMLInputElement) {
		inputRef.current = node;
		return () => {
			if (inputRef.current === node) {
				inputRef.current = null;
			}
		};
	}

	// As Base UI's `useMergedRefs(inputRef, externalInputRef, validation.inputRef)`: the switch
	// sets the field's shared `inputRef` rather than registering its input, so the last switch
	// mounted in a field is the one the field validates.
	function attachValidationInput(node: HTMLInputElement) {
		const validationInputRef = field.validation.inputRef;
		validationInputRef.current = node;
		return () => {
			validationInputRef.current = null;
		};
	}
</script>

{#snippet content()}
	{@render children?.(state)}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[switchRef, buttonRef]}
	{stateAttributesMapping}
	props={mergeProps(
		rootProps,
		elementProps,
		getButtonProps,
		(props: Record<string | symbol, unknown>) =>
			field.validation.getValidationProps(disabled, props),
	)}
	children={content}
/>
{#if !checked && name && uncheckedValue !== undefined}
	<input type="hidden" {form} {name} value={uncheckedValue} {disabled} />
{/if}
<input
	{...inputProps}
	bind:this={inputRefProp}
	{@attach attachInput}
	{@attach attachValidationInput}
/>
