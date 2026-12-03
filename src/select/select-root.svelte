<!--
	Ported from mui/base-ui packages/react/src/select/root/SelectRoot.tsx @ v1.9.0
	Svelte: `value` is bindable and `inputRef` binds the hidden input (see DIVERGENCES.md). React's
	`onChange` on the hidden input is the DOM `input` event.
-->
<script lang="ts" generics="Value, Multiple extends boolean | undefined = false">
	import { untrack } from 'svelte';
	import { visuallyHidden, visuallyHiddenInput } from '../base/utils/visuallyHidden.js';
	import { usePreviousValue } from '../base/utils/usePreviousValue.svelte.js';
	import { isElementDisabled } from '../base/utils/isElementDisabled.js';
	import { useControlled } from '../base/utils/useControlled.svelte.js';
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { ReactStore } from '../base/utils/store/index.js';
	import { EMPTY_ARRAY, EMPTY_OBJECT, NOOP } from '../base/utils/empty.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useDismiss } from '../base/react/floating-ui-react/hooks/useDismiss.svelte.js';
	import { useFloatingRootContext } from '../base/react/floating-ui-react/hooks/useFloatingRootContext.svelte.js';
	import { provideReactTreeScope } from '../base/react/floating-ui-react/utils/reactTreeScope.js';
	import { useListNavigation } from '../base/react/floating-ui-react/hooks/useListNavigation.svelte.js';
	import { useTypeahead } from '../base/react/floating-ui-react/hooks/useTypeahead.svelte.js';
	import {
		setSelectFloatingContext,
		setSelectRootContext,
	} from '../base/react/select/root/SelectRootContext.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useRegisterFieldControl } from '../base/react/internals/field-register-control/useRegisterFieldControl.svelte.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { useUnmountAfterClose } from '../base/react/internals/useUnmountAfterClose.svelte.js';
	import { selectors } from '../base/react/select/store.js';
	import type { SelectStoreContext, State as StoreState } from '../base/react/select/store.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import {
		attachPreventUnmountOnClose,
		FOCUSABLE_POPUP_PROPS,
	} from '../base/react/utils/popups/popupStoreUtils.svelte.js';
	import { useFormContext } from '../base/react/internals/form-context/FormContext.js';
	import { stringifyAsLabel, stringifyAsValue } from '../base/react/internals/resolveValueLabel.js';
	import {
		defaultItemEquality,
		findSelectionIndex,
		isSelectedValueDirty,
	} from '../base/react/internals/itemEquality.js';
	import { useValueChanged } from '../base/react/internals/useValueChanged.svelte.js';
	import { useOpenInteractionType } from '../base/react/utils/useOpenInteractionType.svelte.js';
	import { getMaxScrollOffset, normalizeScrollOffset } from '../base/react/utils/scrollEdges.js';
	import { mergeProps, styleToString } from '../internal/merge-props.js';
	import type {
		SelectRootChangeEventDetails,
		SelectRootOpenChangeEventDetails,
		SelectRootProps,
	} from './types.js';

	/**
	 * Groups all parts of the select.
	 * Doesn't render its own HTML element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		id: idProp,
		value: valueProp = $bindable(),
		defaultValue = null,
		onValueChange,
		// Svelte: `open` is bindable (DIVERGENCES.md, "bind:open").
		open: openProp = $bindable(),
		defaultOpen = false,
		onOpenChange,
		name: nameProp,
		form,
		autoComplete,
		disabled: disabledProp = false,
		readOnly = false,
		required = false,
		modal = true,
		actionsRef,
		inputRef = $bindable(),
		onOpenChangeComplete,
		items,
		multiple = false as Multiple,
		itemToStringLabel,
		itemToStringValue,
		isItemEqualToValue = defaultItemEquality,
		highlightItemOnHover = true,
		children,
	}: SelectRootProps<Value, Multiple> = $props();

	const uid = $props.id();

	const { clearErrors } = useFormContext();
	const field = useFieldRootContext();
	const { setDirty, setTouched, setFilled, validation } = field;
	const setFieldFocused = field.setFocused;

	const generatedId = useLabelableId(() => ({ id: idProp }), uid);

	const disabled = $derived(field.disabled || disabledProp);
	const name = $derived(field.name ?? nameProp);

	const valueState = useControlled<any>({
		controlled: () => valueProp,
		default: () => (multiple ? (defaultValue ?? EMPTY_ARRAY) : defaultValue),
		name: 'Select',
		state: 'value',
	});
	const value = $derived(valueState.value);

	const openState = useControlled<boolean>({
		controlled: () => openProp,
		default: () => defaultOpen,
		name: 'Select',
		state: 'open',
	});
	const open = $derived(openState.value);

	const listRef: { current: Array<HTMLElement | null> } = { current: [] };
	const labelsRef: { current: Array<string | null> } = { current: [] };
	const popupRef: { current: HTMLDivElement | null } = { current: null };
	const scrollHandlerRef: { current: ((el: HTMLDivElement) => void) | null } = { current: null };
	const scrollArrowsMountedCountRef = { current: 0 };
	const valueRef: { current: HTMLSpanElement | null } = { current: null };
	const valuesRef: { current: Array<any> } = { current: [] };
	const typingRef = { current: false };
	const firstItemTextRef: { current: HTMLElement | null } = { current: null };
	const selectedItemTextRef: { current: HTMLElement | null } = { current: null };
	const selectionRef = {
		current: {
			allowSelectedMouseUp: false,
			allowUnselectedMouseUp: false,
			dragY: 0,
		},
	};
	const alignItemWithTriggerActiveRef = { current: false };
	const initialValueRef = { current: untrack(() => value) };

	const interactionType = useOpenInteractionType(() => open);

	const store = untrack(
		() =>
			new ReactStore<StoreState, SelectStoreContext, typeof selectors>(
				{
					id: generatedId(),
					labelId: undefined,
					modal,
					multiple: Boolean(multiple),
					disabled,
					readOnly,
					required,
					highlightItemOnHover,
					itemToStringLabel: itemToStringLabel as StoreState['itemToStringLabel'],
					itemToStringValue: itemToStringValue as StoreState['itemToStringValue'],
					isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
					value,
					open,
					// Seeded with the initial values of `useUnmountAfterClose`, which is called after the
					// store because its unmount cleanup writes to it. `useSyncedValues` keeps them in sync.
					mounted: open,
					transitionStatus: undefined,
					items,
					forceMount: false,
					openMethod: null,
					activeIndex: null,
					selectedIndex: null,
					popupProps: EMPTY_OBJECT,
					triggerProps: EMPTY_OBJECT,
					itemRoot: {
						props: EMPTY_OBJECT,
						multiple: Boolean(multiple),
						disabled,
						readOnly,
						isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
					},
					triggerElement: null,
					positionerElement: null,
					listElement: null,
					popupSide: null,
					scrollUpArrowVisible: false,
					scrollDownArrowVisible: false,
					hasScrollArrows: false,
				},
				{
					setValue: NOOP,
					setOpen: NOOP,
					handleScrollArrowVisibility: NOOP,
					onOpenChangeComplete: NOOP,
					listRef,
					popupRef,
					scrollHandlerRef,
					scrollArrowsMountedCountRef,
					valueRef,
					valuesRef,
					labelsRef,
					typingRef,
					selectionRef,
					firstItemTextRef,
					selectedItemTextRef,
					alignItemWithTriggerActiveRef,
					initialValueRef,
				},
				selectors,
			),
	);

	let preventUnmountOnClose = $state(false);
	const unmountAfterClose = useUnmountAfterClose(() => ({
		open,
		ref: popupRef,
		preventUnmountOnClose,
		setPreventUnmountOnClose(next) {
			preventUnmountOnClose = next;
		},
		onUnmount() {
			store.update({
				activeIndex: null,
				openMethod: null,
				scrollUpArrowVisible: false,
				scrollDownArrowVisible: false,
			});
			onOpenChangeComplete?.(false);
		},
	}));
	const handleUnmount = unmountAfterClose.forceUnmount;

	const activeIndex = $derived(store.useState('activeIndex'));
	const selectedIndex = $derived(store.useState('selectedIndex'));
	const triggerElement = $derived(store.useState('triggerElement'));
	const positionerElement = $derived(store.useState('positionerElement'));

	const previousOpenMethod = usePreviousValue(() => interactionType.openMethod);
	// Svelte: read the previous value before the `??` short-circuits, so `usePreviousValue` sees
	// every change, as it does on each React render.
	const renderedOpenMethod = $derived.by(() => {
		const previous = previousOpenMethod();
		return interactionType.openMethod ?? previous;
	});

	const serializedValue = $derived.by(() => {
		// In multiple mode the shared input is nameless; per-value entries are submitted via
		// `hiddenInputs`. Its value is therefore irrelevant, and passing the whole array to
		// `stringifyAsValue` would invoke a user `itemToStringValue` with an array it doesn't expect.
		if (multiple) {
			return '';
		}
		return stringifyAsValue(value, itemToStringValue);
	});

	const fieldStringValue = $derived.by(() => {
		if (multiple && Array.isArray(value)) {
			return value.map((currentValue) => stringifyAsValue(currentValue, itemToStringValue));
		}
		return stringifyAsValue(value, itemToStringValue);
	});

	const controlRef = {
		get current() {
			return store.state.triggerElement;
		},
	};
	function getStringifiedValueForForm() {
		return fieldStringValue;
	}

	useRegisterFieldControl(controlRef, () => ({
		id: generatedId(),
		value,
		getFormValueOverride: getStringifiedValueForForm,
		enabled: !disabled,
		name: nameProp,
	}));

	// Mirror the `hasSelectedValue` store selector so the Field's filled state agrees with the
	// trigger/value placeholder semantics (a value serializing to `''` counts as empty).
	const hasSelectedValue = $derived(
		multiple ? Array.isArray(value) && value.length > 0 : value != null && serializedValue !== '',
	);

	useIsoLayoutEffect(
		() => {
			setFilled(hasSelectedValue);
		},
		() => [hasSelectedValue, setFilled],
	);

	useIsoLayoutEffect(
		function syncSelectedIndex() {
			const nextIndex = findSelectionIndex(
				valuesRef.current,
				value,
				isItemEqualToValue as StoreState['isItemEqualToValue'],
				Boolean(multiple),
			);

			if (nextIndex === null) {
				selectedItemTextRef.current = null;
			}

			if (open) {
				return;
			}

			store.set('selectedIndex', nextIndex);
		},
		() => [multiple, open, value, isItemEqualToValue, store],
	);

	useValueChanged(
		() => value,
		() => {
			clearErrors(name);
			setDirty(
				isSelectedValueDirty(
					value,
					field.validityData.initialValue,
					isItemEqualToValue as StoreState['isItemEqualToValue'],
				),
			);

			validation.change(value);
		},
	);

	function setOpen(nextOpen: boolean, eventDetails: SelectRootChangeEventDetails) {
		const openEventDetails = eventDetails as SelectRootOpenChangeEventDetails;
		const shouldPreventUnmountOnClose = attachPreventUnmountOnClose(openEventDetails);
		onOpenChange?.(nextOpen, openEventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		if (openProp !== undefined) {
			openProp = nextOpen;
		}

		if (!nextOpen) {
			preventUnmountOnClose = shouldPreventUnmountOnClose();
		}
		openState.setValue(nextOpen);

		if (
			!nextOpen &&
			(eventDetails.reason === REASONS.focusOut || eventDetails.reason === REASONS.outsidePress)
		) {
			setTouched(true);
			setFieldFocused(false);

			if (field.validationMode === 'onBlur') {
				validation.commit(untrack(() => value));
			}
		}
	}

	// `useImperativeHandle(actionsRef, …)`
	useIsoLayoutEffect(
		() => {
			if (!actionsRef) {
				return undefined;
			}
			actionsRef.current = {
				unmount: handleUnmount,
				close: () => {
					if (store.state.open) {
						setOpen(false, createChangeEventDetails(REASONS.imperativeAction));
					}
				},
			};
			return () => {
				actionsRef.current = null;
			};
		},
		() => [actionsRef],
	);

	function setValue(nextValue: any, eventDetails: SelectRootChangeEventDetails) {
		onValueChange?.(nextValue, eventDetails);

		if (eventDetails.isCanceled) {
			return;
		}

		valueState.setValue(nextValue);
		// DIVERGENCE: `value` is bindable (PORTING.md), so a controlled select writes the new value
		// back to the parent's binding.
		if (valueProp !== undefined) {
			valueProp = nextValue;
		}
	}

	function handleScrollArrowVisibility(scroller: HTMLElement) {
		const maxScrollTop = getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
		const scrollTop = normalizeScrollOffset(scroller.scrollTop, maxScrollTop);
		const shouldShowUp = scrollTop > 0;
		const shouldShowDown = scrollTop < maxScrollTop;

		store.set('scrollUpArrowVisible', shouldShowUp);
		store.set('scrollDownArrowVisible', shouldShowDown);
	}

	// Svelte: stands in for React's event bubbling through portals (see reactTreeScope.ts).
	provideReactTreeScope();

	const floatingContext = useFloatingRootContext(
		() => ({
			open,
			onOpenChange: setOpen as (open: boolean, details: SelectRootChangeEventDetails) => void,
			elements: {
				reference: triggerElement,
				floating: positionerElement,
			},
		}),
		`${uid}-floating`,
	);

	// `readOnly` locks the value, not the interaction: the popup can be opened and browsed so the
	// user can see the available options and which one is selected. Committing a value is blocked
	// separately in `SelectItem` and in the hidden input's autofill handler.
	const click = useClick(floatingContext, () => ({
		enabled: !disabled,
		event: 'mousedown',
	}));

	const dismiss = useDismiss(floatingContext);

	const listNavigation = useListNavigation(floatingContext, () => ({
		enabled: !disabled,
		listRef,
		activeIndex,
		selectedIndex,
		disabledIndices: EMPTY_ARRAY,
		onNavigate(nextActiveIndex) {
			// Retain the highlight while transitioning out.
			if (nextActiveIndex === null && !open) {
				return;
			}

			store.set('activeIndex', nextActiveIndex);
		},
		focusItemOnHover: highlightItemOnHover,
	}));

	const typeahead = useTypeahead(floatingContext, () => ({
		// Typeahead on an open popup only moves the highlight, so it remains available while
		// `readOnly`. The closed-trigger variant commits a value instead, so it doesn't.
		enabled: !disabled && (open || (!readOnly && !multiple)),
		listRef: labelsRef,
		activeIndex,
		selectedIndex,
		// Skip disabled items while matching so typeahead advances to the next selectable item
		// (a click can never select a disabled item and native `<select>` skips them too). Resolve
		// the disabled state from the element via the attribute-only `isElementDisabled` so the
		// hidden, force-mounted items used for closed-trigger typeahead aren't dropped by the
		// `elementsRef`/visibility filter that `disabledIndices` deliberately sidesteps.
		disabledIndices: (index: number) => isElementDisabled(listRef.current[index] ?? null),
		onMatch(index) {
			if (open) {
				store.set('activeIndex', index);
			} else {
				setValue(valuesRef.current[index], createChangeEventDetails(REASONS.none));
			}
		},
		onTyping(typing) {
			typingRef.current = typing;
		},
	}));

	// `Select.Trigger` applies the id itself from the store, so it's deliberately not merged here.
	const mergedTriggerProps = $derived(
		mergeProps(
			typeahead.reference,
			listNavigation.reference,
			dismiss.reference,
			click.reference,
			interactionType.triggerProps,
		),
	);

	const popupProps = $derived(
		mergeProps(
			FOCUSABLE_POPUP_PROPS,
			typeahead.floating,
			listNavigation.floating,
			dismiss.floating,
		),
	);

	const itemProps = $derived(listNavigation.item ?? EMPTY_OBJECT);
	const itemRoot = $derived({
		props: itemProps,
		multiple: Boolean(multiple),
		disabled,
		readOnly,
		isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
	});

	store.useContextCallback('setValue', () => setValue);
	store.useContextCallback('setOpen', () => setOpen);
	store.useContextCallback('handleScrollArrowVisibility', () => handleScrollArrowVisibility);
	store.useContextCallback('onOpenChangeComplete', () => onOpenChangeComplete);

	// The prop bags must be in the store before the parts render. `useSyncedValues` writes in a
	// pre-update effect, after the parts have initialized.
	untrack(() => {
		store.update({
			popupProps,
			triggerProps: mergedTriggerProps,
			itemRoot,
		});
	});

	store.useSyncedValues(() => ({
		id: generatedId(),
		modal,
		multiple: Boolean(multiple),
		disabled,
		readOnly,
		required,
		highlightItemOnHover,
		value,
		open,
		mounted: unmountAfterClose.mounted,
		transitionStatus: unmountAfterClose.transitionStatus,
		popupProps,
		triggerProps: mergedTriggerProps,
		itemRoot,
		items,
		itemToStringLabel: itemToStringLabel as StoreState['itemToStringLabel'],
		itemToStringValue: itemToStringValue as StoreState['itemToStringValue'],
		isItemEqualToValue: isItemEqualToValue as StoreState['isItemEqualToValue'],
		openMethod: renderedOpenMethod,
	}));

	setSelectRootContext(store);
	setSelectFloatingContext(floatingContext);

	const hiddenInputName = $derived(multiple ? undefined : name);

	const hiddenInputValues = $derived.by(() => {
		if (!multiple || !Array.isArray(value) || !name) {
			return null;
		}

		return value.map((v) => stringifyAsValue(v, itemToStringValue));
	});

	const hiddenInputProps = $derived(
		validation.getValidationProps(disabled, {
			onfocus() {
				// Move focus to the trigger element when the hidden input is focused.
				store.state.triggerElement?.focus({
					// Supported in Chrome from 144 (January 2026)
					focusVisible: true,
				} as FocusOptions);
			},
			// Handle browser autofill.
			oninput(event: Event) {
				const input = event.currentTarget as HTMLInputElement;
				try {
					if (event.defaultPrevented || disabled || readOnly) {
						return;
					}

					const nextValue = input.value;
					const details = createChangeEventDetails(REASONS.none, event);

					const handleChange = () => {
						if (multiple) {
							// Browser autofill only writes a single scalar value.
							return;
						}

						// Preserve the original serialized matching, then fall back to rendered text,
						// which browsers can autofill for primitive values like
						// `value="US">United States`.
						const nextValueLower = nextValue.toLowerCase();
						let matchingIndex = valuesRef.current.findIndex(
							(candidate) =>
								stringifyAsValue(candidate, itemToStringValue).toLowerCase() === nextValueLower ||
								stringifyAsLabel(candidate, itemToStringLabel).toLowerCase() === nextValueLower,
						);

						if (matchingIndex === -1) {
							matchingIndex = valuesRef.current.findIndex((_, index) => {
								const renderedLabel = labelsRef.current[index];
								return renderedLabel != null && renderedLabel.toLowerCase() === nextValueLower;
							});
						}

						const matchingValue = valuesRef.current[matchingIndex];
						if (matchingValue != null) {
							// `setValue` may be canceled by `onValueChange`; rely on `useValueChanged` to
							// mark the field dirty and run validation only when the value actually changes.
							setValue(matchingValue, details);
						}
					};

					store.set('forceMount', true);
					queueMicrotask(handleChange);
				} finally {
					// Svelte: put the text back as React's controlled input does. A matched autofill
					// value re-renders it.
					if (input.value !== serializedValue) {
						input.value = serializedValue;
					}
				}
			},
		}),
	);

	function attachHiddenInput(node: HTMLInputElement) {
		validation.inputRef.current = node;
		inputRef = node;
		return () => {
			if (validation.inputRef.current === node) {
				validation.inputRef.current = null;
			}
			if (inputRef === node) {
				inputRef = null;
			}
		};
	}
</script>

{@render children?.()}
<input
	{...hiddenInputProps}
	{@attach attachHiddenInput}
	id={generatedId() && hiddenInputName == null ? `${generatedId()}-hidden-input` : undefined}
	{form}
	name={hiddenInputName}
	autocomplete={autoComplete as never}
	value={serializedValue}
	{disabled}
	required={required && !(multiple && hasSelectedValue)}
	readonly={readOnly}
	style={styleToString(name ? visuallyHiddenInput : visuallyHidden)}
	tabindex={-1}
	aria-hidden="true"
/>
{#if hiddenInputValues}
	<!-- PORT: React keys these by the serialized value and only warns on a duplicate. A keyed
	     each block throws on one, and two values can serialize alike, so these are keyed by
	     position. -->
	{#each hiddenInputValues as hiddenValue, index (index)}
		<input type="hidden" {form} {name} value={hiddenValue} {disabled} />
	{/each}
{/if}
