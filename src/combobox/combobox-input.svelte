<!--
	Ported from mui/base-ui packages/react/src/combobox/input/ComboboxInput.tsx @ v1.9.0
	Svelte: React's `onChange` is the DOM `input` event. The input's value is controlled: a change
	the root doesn't take is reverted after the event, as React reverts a controlled input.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { platform } from '../base/utils/platform/index.js';
	import { useBaseUiId } from '../base/react/internals/useBaseUiId.js';
	import {
		useComboboxInputValueContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { triggerStateAttributesMapping } from '../base/react/combobox/utils/stateAttributesMapping.js';
	import {
		DEFAULT_FIELD_ROOT_CONTEXT,
		useFieldRootContext,
	} from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import FieldRootContextProvider from '../base/react/internals/field-root-context/FieldRootContextProvider.svelte';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { DEFAULT_FIELD_STATE_ATTRIBUTES } from '../base/react/internals/field-constants/constants.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { useComboboxChipsContext } from '../base/react/combobox/chips/ComboboxChipsContext.js';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { useComboboxPositionerContext } from '../base/react/combobox/positioner/ComboboxPositionerContext.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { getHighlightReason } from '../base/react/utils/getHighlightReason.js';
	import { useDirection } from '../base/react/internals/direction-context/DirectionContext.svelte.js';
	import ComboboxInternalDismissButton from '../base/react/combobox/utils/ComboboxInternalDismissButton.svelte';
	import {
		clickHighlightedItem,
		getChipNavigationKeys,
		useListEmpty,
		usePopupSide,
	} from '../base/react/combobox/utils/parts.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxInputProps, ComboboxInputState } from './types.js';

	/**
	 * A text input to search for items in the list.
	 * Renders an `<input>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		disabled: disabledProp = false,
		id: idProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxInputProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setTouched, validation } = field;
	const labelable = useLabelableContext();
	const comboboxChipsContext = useComboboxChipsContext();
	const positioning = useComboboxPositionerContext(true);
	const hasPositionerParent = Boolean(positioning);
	const store = useComboboxRootContext();
	// `inputValue` can't be placed in the store.
	// https://github.com/mui/base-ui/issues/2703
	const inputValueContext = useComboboxInputValueContext();
	const inputValue = $derived(inputValueContext.current);
	const direction = useDirection();

	const required = $derived(store.useState('required'));
	const comboboxDisabled = $derived(store.useState('disabled'));
	const readOnly = $derived(store.useState('readOnly'));
	const name = $derived(store.useState('name'));
	const form = $derived(store.useState('form'));
	const selectionMode = $derived(store.useState('selectionMode'));
	const autoHighlightMode = $derived(store.useState('autoHighlight'));
	const inputProps = $derived(store.useState('inputProps'));
	const triggerProps = $derived(store.useState('triggerProps'));
	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const selectedValue = $derived(store.useState('selectedValue'));
	const rootId = $derived(store.useState('id'));
	const inline = $derived(store.useState('inline'));
	const modal = $derived(store.useState('modal'));

	const autoHighlightEnabled = $derived(Boolean(autoHighlightMode));
	const getPopupSide = usePopupSide(store);
	const popupSide = $derived(getPopupSide());
	const disabled = $derived(field.disabled || comboboxDisabled || disabledProp);
	const getListEmpty = useListEmpty();
	const listEmpty = $derived(getListEmpty());

	const setFocused = useSetFieldFocused(() => disabled, store.context.inputRef);

	const isInsidePopup = $derived(hasPositionerParent || inline);
	const focusManagerModal = $derived(!isInsidePopup || modal);
	const id = $derived(useBaseUiId(idProp ?? (!isInsidePopup ? rootId : undefined), uid));
	const fieldStateForInput = $derived(
		hasPositionerParent ? DEFAULT_FIELD_STATE_ATTRIBUTES : field.state,
	);

	let composingValue = $state<string | null>(null);
	let isComposing = false;
	let lastActiveIndex: number | null = null;

	// Restore the saved highlight on refocus only within the same open cycle.
	useIsoLayoutEffect(
		() => {
			if (!open) {
				lastActiveIndex = null;
			}
		},
		() => [open],
	);

	const inputOwnsFormValue = $derived(selectionMode === 'none' && !hasPositionerParent);

	// A React ref callback never subscribes; this runs inside the render element's attachment, so
	// reading store state there would re-run the attachment on every update it makes.
	function setInputElement(element: HTMLElement | null) {
		untrack(() => applyInputElement(element));
	}

	function applyInputElement(element: HTMLElement | null) {
		const nextIsInsidePopup = hasPositionerParent || store.state.inline;

		if (nextIsInsidePopup && !store.state.hasInputValue) {
			store.context.setInputValue('', createChangeEventDetails(REASONS.none));
		}

		store.update({
			inputElement: element as HTMLInputElement | null,
			inputInsidePopup: nextIsInsidePopup,
			inputOwnsFormValue: untrack(() => inputOwnsFormValue),
		});
	}

	const validationProps = $derived(
		hasPositionerParent ? elementProps : validation.getValidationProps(disabled, elementProps),
	);

	function clearHighlight(event: Event) {
		store.context.setIndices({
			activeIndex: null,
			selectedIndex: null,
			type: getHighlightReason(event),
			event,
		});
	}

	const inputState: ComboboxInputState = $derived({
		...fieldStateForInput,
		open,
		disabled,
		readOnly,
		popupSide,
		listEmpty,
	});

	function handleKeyDown(event: KeyboardEvent) {
		if (!comboboxChipsContext) {
			return undefined;
		}

		let nextIndex: number | undefined;

		const renderedChipsCount = comboboxChipsContext.chipsRef.current.length;
		const [previousChipKey] = getChipNavigationKeys(direction());
		const input = event.currentTarget as HTMLInputElement;

		if (
			event.key === previousChipKey &&
			(input.selectionStart ?? 0) === 0 &&
			selectedValue.length > 0
		) {
			event.preventDefault();
			nextIndex = renderedChipsCount > 0 ? renderedChipsCount - 1 : undefined;
		}

		return nextIndex;
	}

	/** The text React's controlled input renders after the update. */
	function revertUncommittedValue(input: HTMLInputElement) {
		const expected = String(composingValue ?? inputValueContext.current ?? '');
		if (input.value !== expected) {
			input.value = expected;
		}
	}

	const ownProps = $derived({
		value: composingValue ?? inputValue,
		'aria-readonly': readOnly || undefined,
		'aria-required': required || undefined,
		'aria-labelledby': labelable.labelId,
		disabled,
		readonly: readOnly,
		required: selectionMode === 'none' ? required : undefined,
		form,
		...(inputOwnsFormValue && name && { name }),
		id,
		onfocus() {
			setFocused(true);

			if (!inline) {
				return;
			}

			const nextActiveIndex = lastActiveIndex;
			lastActiveIndex = null;

			if (
				nextActiveIndex == null ||
				// `valuesRef` can be sparse, so guard against restoring a removed slot.
				!Object.hasOwn(store.context.valuesRef.current, nextActiveIndex)
			) {
				return;
			}

			store.context.setIndices({ activeIndex: nextActiveIndex });
		},
		onblur() {
			setTouched(true);
			setFocused(false);

			const activeIndex = store.state.activeIndex;
			if (inline && activeIndex !== null && autoHighlightMode !== 'always') {
				lastActiveIndex = activeIndex;
				store.context.setIndices({ activeIndex: null });
			}

			if (field.validationMode === 'onBlur') {
				const valueToValidate = selectionMode === 'none' ? inputValue : selectedValue;
				validation.commit(valueToValidate);
			}
		},
		oncompositionstart(event: CompositionEvent) {
			if (platform.os.android) {
				return;
			}
			isComposing = true;
			composingValue = (event.currentTarget as HTMLInputElement).value;
		},
		oncompositionend(event: CompositionEvent) {
			isComposing = false;
			const input = event.currentTarget as HTMLInputElement;
			const next = input.value;
			composingValue = null;
			store.context.setInputValue(next, createChangeEventDetails(REASONS.inputChange, event));
			revertUncommittedValue(input);
		},
		oninput(event: Event) {
			const input = event.currentTarget as HTMLInputElement;
			try {
				handleInput(event, input);
			} finally {
				revertUncommittedValue(input);
			}
		},
		onkeydown(event: KeyboardEvent) {
			if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
				return;
			}

			if (disabled || readOnly) {
				// Browsing can highlight an item, and Enter there must not submit the form.
				if (readOnly && event.key === 'Enter' && open && store.state.activeIndex !== null) {
					stopEvent(event);
				}
				return;
			}

			const input = event.currentTarget as HTMLInputElement;
			const scrollAmount = input.scrollWidth - input.clientWidth;
			const isRTL = direction() === 'rtl';

			if (event.key === 'Home') {
				stopEvent(event);
				const cursor = platform.engine.gecko && isRTL ? input.value.length : 0;
				input.setSelectionRange(cursor, cursor);
				input.scrollLeft = 0;
				return;
			}

			if (event.key === 'End') {
				stopEvent(event);
				const cursor = platform.engine.gecko && isRTL ? 0 : input.value.length;
				input.setSelectionRange(cursor, cursor);
				input.scrollLeft = isRTL ? -scrollAmount : scrollAmount;
				return;
			}

			if (!mounted && event.key === 'Escape') {
				const isClear =
					selectionMode === 'multiple' && Array.isArray(selectedValue)
						? selectedValue.length === 0
						: selectedValue === null;

				const details = createChangeEventDetails(REASONS.escapeKey, event);
				const value = selectionMode === 'multiple' ? [] : null;
				store.context.setInputValue('', details);
				store.context.setSelectedValue(value, details);

				if (!isClear && !store.state.inline && !details.isPropagationAllowed) {
					event.stopPropagation();
				}

				return;
			}

			// Handle deletion when the input is empty.
			if (
				comboboxChipsContext &&
				event.key === 'Backspace' &&
				input.value === '' &&
				Array.isArray(selectedValue) &&
				selectedValue.length > 0
			) {
				const renderedChipsCount = comboboxChipsContext.chipsRef.current.length;
				const removalIndex =
					renderedChipsCount > 0 ? renderedChipsCount - 1 : selectedValue.length - 1;

				const newValue = selectedValue.filter((_: any, index: number) => index !== removalIndex);
				// If the removed item was also the active (highlighted) item, clear highlight
				clearHighlight(event);
				store.context.setSelectedValue(newValue, createChangeEventDetails(REASONS.none, event));
				return;
			}

			const nextIndex = handleKeyDown(event);

			if (nextIndex !== undefined) {
				comboboxChipsContext?.chipsRef.current[nextIndex]?.focus();
			}

			// event.isComposing
			if (event.which === 229) {
				return;
			}

			if (event.key === 'Enter' && open) {
				const activeIndex = store.state.activeIndex;

				if (activeIndex === null) {
					if (inline) {
						return;
					}

					// Allow form submission when no item is highlighted.
					store.context.setOpen(false, createChangeEventDetails(REASONS.none, event));
					return;
				}

				stopEvent(event);
				clickHighlightedItem(store, activeIndex, event);
			}
		},
	});

	function handleInput(nativeEvent: Event, input: HTMLInputElement) {
		// Autofill may not provide `inputType` (Chrome) or may report
		// `insertReplacementText` (Firefox).
		const inputType = (nativeEvent as InputEvent).inputType;
		const autofillLikeInput = !inputType || inputType === 'insertReplacementText';
		// During composition the input is always considered typed into.
		const shouldOpenOnInput = isComposing || !autofillLikeInput;

		function maybeOpenOnInput(trimmed: string) {
			if (readOnly || disabled || !trimmed || !shouldOpenOnInput) {
				return;
			}

			store.context.setOpen(true, createChangeEventDetails(REASONS.inputChange, nativeEvent));
			// When autoHighlight is enabled, keep the highlight (will be set to 0 in root).
			if (!autoHighlightEnabled) {
				clearHighlight(nativeEvent);
			}
		}

		// During IME composition, avoid propagating controlled updates to prevent
		// filtering the options prematurely so `Empty` won't show incorrectly.
		// We can't rely on this check for Android due to how it handles composition
		// events with some keyboards (e.g. Samsung keyboard with predictive text on
		// treats all text as always-composing).
		// https://github.com/mui/base-ui/issues/2942
		if (isComposing) {
			const nextVal = input.value;
			composingValue = nextVal;

			if (nextVal === '' && !store.state.openOnInputClick && !store.state.inputInsidePopup) {
				store.context.setOpen(false, createChangeEventDetails(REASONS.inputClear, nativeEvent));
			}

			const trimmed = nextVal.trim();
			const shouldMaintainHighlight = autoHighlightEnabled && trimmed !== '';

			maybeOpenOnInput(trimmed);

			if (open && store.state.activeIndex !== null && !shouldMaintainHighlight) {
				clearHighlight(nativeEvent);
			}

			return;
		}

		const nextValue = input.value;
		const inputChangeDetails = createChangeEventDetails(REASONS.inputChange, nativeEvent);
		store.context.setInputValue(nextValue, inputChangeDetails);

		if (inputChangeDetails.isCanceled) {
			return;
		}

		const empty = nextValue === '';
		const clearDetails = createChangeEventDetails(REASONS.inputClear, nativeEvent);

		if (empty && !store.state.inputInsidePopup) {
			if (selectionMode === 'single') {
				store.context.setSelectedValue(null, clearDetails);
			}

			if (!store.state.openOnInputClick) {
				store.context.setOpen(false, clearDetails);
			}
		}

		maybeOpenOnInput(nextValue.trim());

		// When the user types, ensure the list resets its highlight so that
		// virtual focus returns to the input (aria-activedescendant is
		// cleared).
		if (open && store.state.activeIndex !== null && !autoHighlightEnabled) {
			clearHighlight(nativeEvent);
		}
	}

	const mergedProps = $derived(mergeProps(inputProps, triggerProps, ownProps, validationProps));
</script>

{#snippet element()}
	<RenderElement
		tag="input"
		{render}
		class={className}
		{style}
		state={inputState}
		bind:ref
		refs={[store.context.inputRef, setInputElement]}
		stateAttributesMapping={triggerStateAttributesMapping}
		props={mergedProps}
		{children}
	/>
{/snippet}

{#if open && focusManagerModal}
	<ComboboxInternalDismissButton ref={store.context.startDismissRef} />
{/if}
{#if hasPositionerParent}
	<FieldRootContextProvider value={DEFAULT_FIELD_ROOT_CONTEXT}>
		{@render element()}
	</FieldRootContextProvider>
{:else}
	{@render element()}
{/if}
