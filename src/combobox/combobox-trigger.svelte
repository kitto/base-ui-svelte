<!-- Ported from mui/base-ui packages/react/src/combobox/trigger/ComboboxTrigger.tsx @ v1.9.0 -->
<script lang="ts">
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { ownerDocument } from '../base/utils/owner.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import {
		useComboboxFloatingContext,
		useComboboxInputValueContext,
		useComboboxRootContext,
	} from '../base/react/combobox/root/ComboboxRootContext.js';
	import { triggerStateAttributesMapping } from '../base/react/combobox/utils/stateAttributesMapping.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { stopEvent } from '../base/react/floating-ui-react/utils/event.js';
	import { contains, getTarget } from '../base/react/floating-ui-react/utils/element.js';
	import { isMouseWithinBounds } from '../base/react/utils/getPseudoElementBounds.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useClick } from '../base/react/floating-ui-react/hooks/useClick.svelte.js';
	import { useTypeahead } from '../base/react/floating-ui-react/hooks/useTypeahead.svelte.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { resolveAriaLabelledBy } from '../base/react/utils/resolveAriaLabelledBy.js';
	import { getComboboxPopupId } from '../base/react/combobox/root/utils/index.js';
	import { useListEmpty, usePopupSide } from '../base/react/combobox/utils/parts.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ComboboxTriggerProps, ComboboxTriggerState } from './types.js';

	/**
	 * A button that opens the popup.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Combobox](https://base-ui.com/react/components/combobox)
	 */
	let {
		render,
		class: className,
		nativeButton = true,
		disabled: disabledProp = false,
		id: idProp,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: ComboboxTriggerProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setTouched, validation } = field;
	const labelable = useLabelableContext();
	const store = useComboboxRootContext();

	const selectionMode = $derived(store.useState('selectionMode'));
	const comboboxDisabled = $derived(store.useState('disabled'));
	const readOnly = $derived(store.useState('readOnly'));
	const required = $derived(store.useState('required'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const listElement = $derived(store.useState('listElement'));
	const storedPopupId = $derived(store.useState('popupId'));
	const triggerProps = $derived(store.useState('triggerProps'));
	const inputInsidePopup = $derived(store.useState('inputInsidePopup'));
	const rootId = $derived(store.useState('id'));
	const comboboxLabelId = $derived(store.useState('labelId'));
	const open = $derived(store.useState('open'));
	const selectedValue = $derived(store.useState('selectedValue'));
	const activeIndex = $derived(store.useState('activeIndex'));
	const selectedIndex = $derived(store.useState('selectedIndex'));
	const hasSelectedValue = $derived(store.useState('hasSelectedValue'));

	const floatingRootContext = useComboboxFloatingContext();
	const inputValue = useComboboxInputValueContext();

	const focusTimeout = useTimeout();

	const disabled = $derived(field.disabled || comboboxDisabled || disabledProp);
	const getListEmpty = useListEmpty();
	const listEmpty = $derived(getListEmpty());
	const getPopupSide = usePopupSide(store);
	const popupSide = $derived(getPopupSide());

	const triggerRef: { current: HTMLElement | null } = { current: null };
	const setFocused = useSetFieldFocused(() => disabled, triggerRef);

	useLabelableId(() => ({ id: inputInsidePopup ? idProp : undefined }), uid);
	const id = $derived(inputInsidePopup ? (idProp ?? rootId) : idProp);
	const ariaLabelledBy = $derived(resolveAriaLabelledBy(labelable.labelId, comboboxLabelId));

	const ariaControls = $derived.by(() => {
		if (open && inputInsidePopup) {
			// Fall back to the default id while the popup registers its own (custom ids are stored
			// once the popup mounts), so `aria-controls` is set on the same flush `open` becomes `true`.
			return storedPopupId ?? getComboboxPopupId(rootId);
		}
		if (open) {
			return listElement?.id;
		}
		return undefined;
	});

	let currentPointerType: PointerEvent['pointerType'] = '';

	function trackPointerType(event: PointerEvent) {
		currentPointerType = event.pointerType;
	}

	const typeahead = useTypeahead(floatingRootContext, () => ({
		// Typeahead on a closed trigger commits a value rather than moving a highlight, so it stays
		// gated on `readOnly`.
		enabled: !open && !readOnly && !comboboxDisabled && selectionMode === 'single',
		listRef: store.context.labelsRef,
		activeIndex,
		selectedIndex,
		onMatch(index) {
			const nextSelectedValue = store.context.valuesRef.current[index];
			if (nextSelectedValue !== undefined) {
				store.context.setSelectedValue(nextSelectedValue, createChangeEventDetails(REASONS.none));
			}
		},
	}));

	const click = useClick(floatingRootContext, () => ({
		enabled: !comboboxDisabled,
		event: 'mousedown',
	}));

	const { buttonRef, getButtonProps } = useButton(() => ({
		native: nativeButton,
		disabled,
	}));

	const triggerState: ComboboxTriggerState = $derived({
		...field.state,
		readOnly,
		open,
		disabled,
		popupSide,
		listEmpty,
		placeholder: selectionMode === 'none' ? false : !hasSelectedValue,
	});

	const setTriggerElement = store.useStateSetter('triggerElement');

	const triggerElementProps = $derived(
		mergeProps(
			triggerProps,
			click.reference,
			typeahead.reference,
			{
				id,
				tabindex: inputInsidePopup ? 0 : -1,
				role: inputInsidePopup ? 'combobox' : undefined,
				'aria-expanded': open,
				'aria-haspopup': inputInsidePopup ? 'dialog' : 'listbox',
				'aria-controls': ariaControls,
				'aria-required': inputInsidePopup ? required || undefined : undefined,
				// Only valid alongside the `combobox` role; without it the trigger is a plain button,
				// and the `Combobox.Input` outside the popup already carries `aria-readonly`.
				'aria-readonly': inputInsidePopup ? readOnly || undefined : undefined,
				'aria-labelledby': ariaLabelledBy,
				onpointerdown: trackPointerType,
				onpointerenter: trackPointerType,
				onfocus() {
					setFocused(true);

					if (disabled) {
						return;
					}

					focusTimeout.start(0, store.context.forceMount);
				},
				onblur(event: FocusEvent) {
					// If focus is moving into the popup, don't count it as a blur.
					if (contains(positionerElement, event.relatedTarget as Element | null)) {
						return;
					}

					setTouched(true);
					setFocused(false);

					if (field.validationMode === 'onBlur') {
						const valueToValidate = selectionMode === 'none' ? inputValue.current : selectedValue;
						validation.commit(valueToValidate);
					}
				},
				onmousedown(event: MouseEvent) {
					if (disabled) {
						return;
					}

					if (!inputInsidePopup) {
						floatingRootContext.set('domReferenceElement', event.currentTarget as Element);
					}

					// Ensure items are registered for initial selection highlight.
					store.context.forceMount();

					if (currentPointerType !== 'touch') {
						store.context.inputRef.current?.focus();

						if (!inputInsidePopup) {
							event.preventDefault();
						}
					}

					if (open) {
						return;
					}

					const doc = ownerDocument(event.currentTarget as Element);

					function handleMouseUp(mouseEvent: MouseEvent) {
						const currentTriggerElement = store.state.triggerElement;
						if (!currentTriggerElement) {
							return;
						}

						const mouseUpTarget = getTarget(mouseEvent) as Element | null;
						const positioner = store.state.positionerElement;
						const list = store.state.listElement;

						if (
							contains(currentTriggerElement, mouseUpTarget) ||
							contains(positioner, mouseUpTarget) ||
							contains(list, mouseUpTarget)
						) {
							return;
						}

						if (isMouseWithinBounds(mouseEvent, currentTriggerElement)) {
							return;
						}

						store.context.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
					}

					if (inputInsidePopup) {
						doc.addEventListener('mouseup', handleMouseUp, { once: true });
					}
				},
				onkeydown(event: KeyboardEvent) {
					if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
						stopEvent(event);
						store.context.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
						store.context.inputRef.current?.focus();
					}
				},
			},
			validation.getValidationProps(disabled, elementProps),
			getButtonProps,
		),
	);
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={triggerState}
	bind:ref
	refs={[buttonRef, triggerRef, setTriggerElement as (element: HTMLElement | null) => void]}
	stateAttributesMapping={triggerStateAttributesMapping}
	props={triggerElementProps}
	{children}
/>
