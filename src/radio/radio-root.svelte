<!--
	Ported from mui/base-ui packages/react/src/radio/root/RadioRoot.tsx @ v1.9.0
-->
<script lang="ts" module>
	// Svelte: each radio's hidden input mapped to a function that puts its `checked` back in step
	// with the radio's state, so a canceled change can restore the radios it unchecked.
	const restoreCheckedByInput = new WeakMap<HTMLInputElement, () => void>();
</script>

<script lang="ts" generics="Value">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { visuallyHidden, visuallyHiddenInput } from '../base/utils/visuallyHidden.js';
	import { EMPTY_OBJECT } from '../base/utils/empty.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { stateAttributesMapping } from '../base/react/radio/utils/stateAttributesMapping.js';
	import { dispatchClickWithModifiers } from '../base/react/utils/dispatchClickWithModifiers.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { ACTIVE_COMPOSITE_ITEM } from '../base/react/internals/composite/constants.js';
	import CompositeItem from '../base/react/internals/composite/item/CompositeItem.svelte';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useFieldItemContext } from '../base/react/field/item/FieldItemContext.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useAriaLabelledBy } from '../base/react/internals/labelable-provider/useAriaLabelledBy.svelte.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { useRadioGroupContext } from '../base/react/radio-group/RadioGroupContext.js';
	import { serializeValue } from '../base/react/internals/serializeValue.js';
	import { setRadioRootContext } from '../base/react/radio/root/RadioRootContext.js';
	import { mergePropsN, styleToString } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import type { RadioRootProps, RadioRootState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled: disabledProp = false,
		readOnly: readOnlyProp = false,
		required: requiredProp = false,
		'aria-labelledby': ariaLabelledByProp,
		value,
		inputRef: inputRefProp = $bindable(),
		nativeButton = false,
		id: idProp,
		children,
		...elementProps
	}: RadioRootProps<Value> = $props();

	const uid = $props.id();

	const groupContext = useRadioGroupContext<Value>();

	const field = useFieldRootContext();
	const { setTouched: setFieldTouched, setFilled } = field;
	const fieldItemContext = useFieldItemContext();
	const labelable = useLabelableContext();

	const disabled = $derived(
		Boolean(field.disabled || fieldItemContext.disabled || groupContext?.disabled || disabledProp),
	);
	const readOnly = $derived(Boolean(groupContext?.readOnly || readOnlyProp));
	const required = $derived(Boolean(groupContext?.required || requiredProp));
	const form = $derived(groupContext?.form);
	const name = $derived(groupContext?.name);
	const validation = groupContext?.validation;

	const checked = $derived(
		groupContext ? groupContext.checkedValue === value : (value as unknown) === '',
	);

	const radioRef: { current: HTMLElement | null } = { current: null };
	const setFieldFocused = useSetFieldFocused(() => disabled, radioRef);
	const inputRef: { current: HTMLInputElement | null } = { current: null };

	function registerInputRef(element: HTMLInputElement | null) {
		return groupContext?.registerInputRef(element);
	}

	useIsoLayoutEffect(
		() => {
			if (inputRef.current?.checked) {
				setFilled(true);
			}
		},
		() => [setFilled],
	);

	useIsoLayoutEffect(
		() => {
			const input = inputRef.current;
			if (!input) {
				return undefined;
			}
			const restore = () => {
				input.checked = checked;
			};
			restoreCheckedByInput.set(input, restore);
			return () => {
				if (restoreCheckedByInput.get(input) === restore) {
					restoreCheckedByInput.delete(input);
				}
			};
		},
		() => [],
	);

	useIsoLayoutEffect(
		() => {
			if (!inputRef.current) {
				return;
			}

			if (disabled && checked) {
				registerInputRef(null);
				return;
			}

			registerInputRef(inputRef.current);
		},
		() => [checked, disabled],
	);

	const id = useBaseUiId(undefined, uid);
	const inputId = useLabelableId(() => ({ id: idProp ?? undefined }), `${uid}-input`);
	const hiddenInputId = $derived(nativeButton ? undefined : inputId());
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

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
		composite: false,
	}));

	function handleInputClick(event: MouseEvent) {
		// Clicks dispatched on the input from the root's `onclick` and `onfocus` are an
		// implementation detail and must not reach ancestors.
		event.stopPropagation();

		const input = event.currentTarget as HTMLInputElement;
		const wasChecked = checked;

		// Svelte: React fires a radio's `onChange` from this click when it checks the input, so the
		// change runs here and its details carry the click. Svelte leaves a native toggle alone when
		// the state it renders does not change, so put the DOM back in step with the state once the
		// change is handled, as React's controlled input does.
		try {
			if (wasChecked || !input.checked) {
				return;
			}

			if (event.defaultPrevented) {
				return;
			}

			if (disabled || readOnly || value === undefined) {
				return;
			}

			const details = createChangeEventDetails(REASONS.none, event);

			groupContext?.setCheckedValue(value, details);

			if (details.isCanceled) {
				return;
			}

			setFieldTouched(true);
		} finally {
			input.checked = checked;
			// Checking a native radio unchecks the others with its name. React restores those
			// "named cousins" of a controlled input after the event, so a canceled change leaves
			// the previously checked radio checked.
			if (input.name) {
				// Search from the root node, as React does: a radio associated through `form=`
				// can sit outside the form element.
				const root = input.getRootNode() as Document | ShadowRoot | HTMLElement;
				for (const cousin of root.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
					if (cousin !== input && cousin.name === input.name && cousin.form === input.form) {
						restoreCheckedByInput.get(cousin)?.();
					}
				}
			}
		}
	}

	const inputProps: HTMLInputAttributes = $derived({
		type: 'radio',
		form,
		id: hiddenInputId,
		name,
		tabindex: -1,
		style: styleToString(name ? visuallyHiddenInput : visuallyHidden),
		'aria-hidden': true,
		...(value !== undefined ? { value: serializeValue(value) } : EMPTY_OBJECT),
		disabled,
		checked,
		required,
		readonly: readOnly,
		onclick: handleInputClick,
		onfocus() {
			radioRef.current?.focus();
		},
	});

	const rootState: RadioRootState = $derived({
		...field.state,
		required,
		disabled,
		readOnly,
		checked,
	});

	setRadioRootContext({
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
	});

	const isRadioGroup = groupContext !== undefined;

	const rootProps = $derived({
		role: 'radio',
		'aria-checked': checked,
		'aria-labelledby': ariaLabelledBy(),
		[ACTIVE_COMPOSITE_ITEM]: checked ? '' : undefined,
		id: nativeButton ? inputId() : id,
		onkeydown(event: KeyboardEvent) {
			if (event.key === 'Enter') {
				// Radio only activates with Space. Preventing the keydown's default
				// stops useButton from turning Enter into a click.
				event.preventDefault();
			}
		},
		onclick(event: MouseEvent) {
			if (event.defaultPrevented || disabled || readOnly) {
				return;
			}

			event.preventDefault();

			const input = inputRef.current;
			if (!input) {
				return;
			}

			dispatchClickWithModifiers(input, event);
		},
		onfocus(event: FocusEvent) {
			setFieldFocused(true);

			if (event.defaultPrevented || disabled || readOnly || !groupContext?.touched) {
				return;
			}

			inputRef.current?.click();

			groupContext.setTouched(false);
		},
		onblur() {
			// A grouped radio's exit is cleared by the group's `contains`-guarded blur handler, so
			// radio-to-radio moves inside the group don't churn the focused state.
			if (!groupContext) {
				setFieldFocused(false);
			}
		},
	});

	const propsList = $derived([
		rootProps,
		elementProps,
		getButtonProps,
		labelable.getDescriptionProps,
		validation
			? (validationProps: Record<string | symbol, unknown>) =>
					validation.getValidationProps(disabled, validationProps)
			: EMPTY_OBJECT,
	]);

	function attachInput(node: HTMLInputElement) {
		inputRef.current = node;
		return () => {
			if (inputRef.current === node) {
				inputRef.current = null;
			}
		};
	}

	function attachGroupInput(node: HTMLInputElement) {
		return registerInputRef(node);
	}

	function registerInput(node: HTMLInputElement) {
		return validation?.registerInput(node, { controlRef: radioRef, value: undefined }) || undefined;
	}
</script>

{#snippet content()}
	{@render children?.(rootState)}
{/snippet}

{#if isRadioGroup}
	<CompositeItem
		tag="span"
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		refs={[radioRef, buttonRef]}
		props={propsList}
		{stateAttributesMapping}
		children={content}
	/>
{:else}
	<RenderElement
		tag="span"
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		refs={[radioRef, buttonRef]}
		{stateAttributesMapping}
		props={mergePropsN(propsList)}
		children={content}
	/>
{/if}
<input
	{...inputProps}
	bind:this={inputRefProp}
	{@attach attachInput}
	{@attach attachGroupInput}
	{@attach registerInput}
/>
