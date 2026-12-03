<!--
	Ported from mui/base-ui packages/react/src/checkbox/root/CheckboxRoot.tsx @ v1.9.0
	Svelte: the hidden input's `indeterminate` is re-asserted by an attachment, which also runs on
	mount, where Base UI uses a layout effect.
-->
<script lang="ts">
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { visuallyHidden, visuallyHiddenInput } from '../base/utils/visuallyHidden.js';
	import { ownerWindow } from '../base/utils/owner.js';
	import { getDefaultFormSubmitter } from '../base/utils/getDefaultFormSubmitter.js';
	import { getCheckboxStateAttributesMapping } from '../base/react/checkbox/utils/getCheckboxStateAttributesMapping.js';
	import { dispatchClickWithModifiers } from '../base/react/utils/dispatchClickWithModifiers.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import type { BaseUIEvent } from '../base/react/internals/types.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useFieldItemContext } from '../base/react/field/item/FieldItemContext.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useAriaLabelledBy } from '../base/react/internals/labelable-provider/useAriaLabelledBy.svelte.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { useCheckboxGroupContext } from '../base/react/checkbox-group/CheckboxGroupContext.js';
	import { setCheckboxRootContext } from '../base/react/checkbox/root/CheckboxRootContext.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import type {
		CheckboxRootChangeEventDetails,
		CheckboxRootProps,
		CheckboxRootState,
	} from './types.js';

	const PARENT_CHECKBOX = 'data-parent';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		checked: checkedProp = $bindable(),
		defaultChecked = false,
		'aria-labelledby': ariaLabelledByProp,
		disabled: disabledProp = false,
		form,
		id: idProp,
		indeterminate = false,
		inputRef: inputRefProp = $bindable(),
		name: nameProp,
		onCheckedChange,
		parent = false,
		readOnly = false,
		required = false,
		uncheckedValue,
		value: valueProp,
		nativeButton = false,
		children,
		...elementProps
	}: CheckboxRootProps = $props();

	const uid = $props.id();

	const { clearErrors } = useFormContext();
	const field = useFieldRootContext();
	const { setDirty, setFilled, setTouched } = field;
	const fieldItemContext = useFieldItemContext();
	const labelable = useLabelableContext();

	const groupContext = useCheckboxGroupContext();
	const parentContext = $derived(
		groupContext?.allValues === undefined ? undefined : groupContext.parent,
	);
	const isGroupedWithParent = $derived(parentContext !== undefined);

	const disabled = $derived(
		Boolean(field.disabled || fieldItemContext.disabled || groupContext?.disabled || disabledProp),
	);
	const name = $derived(field.name ?? nameProp);
	const value = $derived(valueProp ?? name);

	const id = useBaseUiId(undefined, uid);

	// A `CheckboxGroup` is the field's control and takes its name from `aria-labelledby`, so the
	// checkboxes sharing its labelable scope must not claim the field's control id: they would all
	// render that one id and collide. A `Field.Item` opens a scope the checkbox does own.
	const ownsControlId = groupContext?.registerControlId !== labelable.registerControlId;

	// `|| undefined` rather than `??`: an empty `id` falls back to the scope's control id.
	const controlId = useLabelableId(
		() => ({ id: idProp || undefined, enabled: ownsControlId }),
		`${uid}-input`,
	);

	const rootId = $derived(nativeButton ? controlId() : id);

	const groupProps: {
		checked?: boolean | undefined;
		indeterminate?: boolean | undefined;
		onCheckedChange?:
			| ((checked: boolean, eventDetails: CheckboxRootChangeEventDetails) => void)
			| undefined;
		'aria-controls'?: string | undefined;
	} = $derived.by(() => {
		if (parentContext) {
			if (parent) {
				return parentContext.getParentProps();
			}
			if (value !== undefined) {
				return parentContext.getChildProps(value);
			}
		}
		return {};
	});

	const groupChecked = $derived(groupProps.checked ?? checkedProp);
	const groupIndeterminate = $derived(groupProps.indeterminate ?? indeterminate);
	const otherGroupProps = $derived.by(() => {
		const {
			checked: _checked,
			indeterminate: _indeterminate,
			onCheckedChange: _onCheckedChange,
			...rest
		} = groupProps;
		return rest;
	});

	const groupValue = $derived(groupContext?.value);

	const controlRef: { current: HTMLElement | null } = { current: null };
	const setFocused = useSetFieldFocused(() => disabled, controlRef);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const validation = groupContext?.validation ?? field.validation;

	const checkedState = useControlled({
		controlled: () =>
			value !== undefined && groupValue !== undefined && !parent
				? groupValue.includes(value)
				: groupChecked,
		default: () => defaultChecked,
		name: 'Checkbox',
		state: 'checked',
	});
	const checked = $derived(checkedState.value);

	const computedChecked = $derived(isGroupedWithParent ? Boolean(groupChecked) : checked);
	const computedIndeterminate = $derived(
		isGroupedWithParent ? groupIndeterminate || indeterminate : indeterminate,
	);

	useRegisterFieldControl(controlRef, () => ({
		id,
		value: checked,
		enabled: !groupContext && !disabled,
		name: nameProp,
	}));

	const registerChildId = $derived(parentContext?.registerChildId);

	const inputRef: { current: HTMLInputElement | null } = { current: null };
	const registeredInputValue = $derived(groupContext ? value : undefined);

	const ariaLabelledBy = useAriaLabelledBy(
		() => ({
			explicitAriaLabelledBy: ariaLabelledByProp ?? undefined,
			labelId: labelable.labelId,
			enableFallback: !nativeButton,
			ariaLabel: (elementProps['aria-label'] as string | null | undefined) ?? undefined,
		}),
		inputRef,
		() => controlId(),
	);

	useIsoLayoutEffect(
		() => {
			// Inside a group, the group derives the filled state from its value.
			if (!groupContext) {
				setFilled(checked);
			}
		},
		() => [checked, computedIndeterminate, groupContext, setFilled],
	);

	useValueChanged(
		() => checked,
		() => {
			if (groupContext) {
				return;
			}

			clearErrors(name);
			setDirty(checked !== field.validityData.initialValue);

			validation.change(checked);
		},
	);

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
			const details = createChangeEventDetails(REASONS.none, event);

			onCheckedChange?.(nextChecked, details);

			if (details.isCanceled) {
				return;
			}

			groupProps.onCheckedChange?.(nextChecked, details);

			if (details.isCanceled) {
				return;
			}

			checkedState.setValue(nextChecked);

			if (value !== undefined && groupContext !== undefined && !parent && !isGroupedWithParent) {
				const nextGroupValue = nextChecked
					? [...groupContext.value, value]
					: groupContext.value.filter((item) => item !== value);

				groupContext.setValue(nextGroupValue, details);
			}

			// DIVERGENCE: `checked` is bindable (PORTING.md), so a controlled checkbox writes the new
			// value back to the parent's binding, once its group (if any) has taken the change.
			if (checkedProp !== undefined && !isGroupedWithParent && !details.isCanceled) {
				checkedProp = nextChecked;
			}
		} finally {
			input.checked = checked;
		}
	}

	const inputProps: HTMLInputAttributes = $derived(
		mergeProps(
			{
				checked,
				disabled,
				form,
				// parent checkboxes unset `name` to be excluded from form submission
				name: parent ? undefined : name,
				// Set `id` to stop Chrome warning about an unassociated input.
				// When using a native button, the `id` is applied to the button instead.
				id: nativeButton ? undefined : controlId(),
				required,
				style: styleToString(name ? visuallyHiddenInput : visuallyHidden),
				tabindex: -1,
				type: 'checkbox',
				'aria-hidden': true,
				onclick(event: MouseEvent) {
					// The click dispatched from the root's `onclick` is an implementation detail
					// and must not reach ancestors, which already receive the original click.
					event.stopPropagation();
					// Svelte: React fires a checkbox's `onChange` from this click, so the change runs
					// here and its details carry the click, with its modifier keys.
					handleInputChange(event);
				},
				onfocus() {
					controlRef.current?.focus();
				},
			},
			valueProp !== undefined
				? { value: (groupContext ? checked && valueProp : valueProp) || '' }
				: EMPTY_OBJECT,
			labelable.getDescriptionProps,
			(props: Record<string | symbol, unknown>) => validation.getValidationProps(disabled, props),
		) as HTMLInputAttributes,
	);

	$effect(() => {
		const context = parentContext;
		const currentValue = value;
		const currentDisabled = disabled;
		if (!context || currentValue === undefined) {
			return undefined;
		}

		const disabledStates = context.disabledStatesRef.current;
		disabledStates.set(currentValue, currentDisabled);

		return () => {
			disabledStates.delete(currentValue);
		};
	});

	const rootState: CheckboxRootState = $derived({
		...field.state,
		checked: computedChecked,
		disabled,
		readOnly,
		required,
		indeterminate: computedIndeterminate,
	});

	setCheckboxRootContext({
		get disabled() {
			return rootState.disabled;
		},
		get touched() {
			return rootState.touched;
		},
		get dirty() {
			return rootState.dirty;
		},
		get valid() {
			return rootState.valid;
		},
		get filled() {
			return rootState.filled;
		},
		get focused() {
			return rootState.focused;
		},
		get checked() {
			return rootState.checked;
		},
		get readOnly() {
			return rootState.readOnly;
		},
		get required() {
			return rootState.required;
		},
		get indeterminate() {
			return rootState.indeterminate;
		},
	});

	const stateAttributesMapping = $derived(getCheckboxStateAttributesMapping(rootState));

	function handleKeyDown(event: BaseUIEvent<KeyboardEvent>) {
		if (event.key !== 'Enter') {
			return;
		}

		// Let consumer `preventDefault()` handlers opt out while defensively stopping
		// any remaining Base UI Enter handling from treating the checkbox as a button.
		event.preventBaseUIHandler();

		if (event.defaultPrevented) {
			return;
		}

		const formToSubmit = inputRef.current?.form ?? null;
		const currentTarget = event.currentTarget as Element;
		const originalPreventDefault = event.preventDefault;
		let preventDefaultCalledAfterPropagation = false;

		event.preventDefault = () => {
			preventDefaultCalledAfterPropagation = true;
			originalPreventDefault.call(event);
		};

		// Enter should not activate/toggle the checkbox. Svelte: DOM events have no synthetic layer,
		// so canceling here would show `defaultPrevented` to the handlers that run after this one.
		// Only a native button has an Enter activation to cancel, so a non-native root leaves the
		// event alone and ancestors can still opt out by calling `preventDefault()`.
		if (nativeButton) {
			originalPreventDefault.call(event);
		}

		ownerWindow(currentTarget).queueMicrotask(() => {
			event.preventDefault = originalPreventDefault;

			if (!preventDefaultCalledAfterPropagation) {
				getDefaultFormSubmitter(formToSubmit)?.click();
			}
		});
	}

	function handleClick(event: MouseEvent) {
		if (readOnly || disabled) {
			return;
		}

		event.preventDefault();

		const input = inputRef.current;
		if (!input) {
			return;
		}

		dispatchClickWithModifiers(input, event);
	}

	const rootProps = $derived(
		mergeProps(
			{
				id: rootId,
				role: 'checkbox',
				'aria-checked': computedIndeterminate ? 'mixed' : computedChecked,
				'aria-readonly': readOnly || undefined,
				'aria-required': required || undefined,
				'aria-labelledby': ariaLabelledBy(),
				[PARENT_CHECKBOX]: parent ? '' : undefined,
				onfocus() {
					setFocused(true);
				},
				onblur() {
					const inputEl = inputRef.current;
					if (!inputEl) {
						return;
					}

					setTouched(true);
					setFocused(false);

					if (field.validationMode === 'onBlur') {
						validation.commit(groupContext ? groupValue : inputEl.checked);
					}
				},
				onkeydown: handleKeyDown,
				onclick: handleClick,
			},
			elementProps,
			otherGroupProps,
			getButtonProps,
			labelable.getDescriptionProps,
			(props: Record<string | symbol, unknown>) => validation.getValidationProps(disabled, props),
		),
	);

	// React reads the id off the rendered element, which includes an id a `render` element sets.
	// A `render` snippet sets it in markup, so read it off the element once it is in the DOM.
	const propsId = $derived(rootProps.id as string | undefined);
	useIsoLayoutEffect(
		() => {
			const renderedId = ref?.id || propsId;
			if (!registerChildId || parent || value === undefined || renderedId === undefined) {
				return undefined;
			}

			return registerChildId(value, renderedId);
		},
		() => [registerChildId, parent, value, propsId, ref],
	);

	function attachInput(node: HTMLInputElement) {
		inputRef.current = node;
		return () => {
			if (inputRef.current === node) {
				inputRef.current = null;
			}
		};
	}

	function registerInput(node: HTMLInputElement) {
		if (parent) {
			return undefined;
		}
		return validation.registerInput(node, { controlRef, value: registeredInputValue }) || undefined;
	}

	function syncIndeterminate(node: HTMLInputElement) {
		// Re-assert on `checked` changes too: clicking the input natively resets `indeterminate`.
		void checked;
		node.indeterminate = computedIndeterminate;
	}
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

<RenderElement
	tag="span"
	{render}
	class={className}
	{style}
	state={rootState}
	bind:ref
	refs={[buttonRef, controlRef]}
	{stateAttributesMapping}
	props={rootProps}
	children={content}
/>
{#if !checked && !groupContext && name && !parent && uncheckedValue !== undefined}
	<input type="hidden" {form} {name} value={uncheckedValue} {disabled} />
{/if}
<input
	{...inputProps}
	bind:this={inputRefProp}
	{@attach attachInput}
	{@attach registerInput}
	{@attach syncIndeterminate}
/>
