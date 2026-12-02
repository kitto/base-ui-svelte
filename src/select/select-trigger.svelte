<!-- Ported from mui/base-ui packages/react/src/select/trigger/SelectTrigger.tsx @ v1.9.0 -->
<script lang="ts" module>
	import { pressableTriggerOpenStateMapping } from '../base/react/utils/popupStateMapping.js';
	import { fieldValidityMapping } from '../base/react/internals/field-constants/constants.js';
	import type { StateAttributesMapping } from '../base/react/internals/getStateAttributesProps.js';
	import type { Side } from '../base/react/internals/useAnchorPositioning.svelte.js';
	import * as SelectTriggerDataAttributes from '../base/react/select/trigger/SelectTriggerDataAttributes.js';
	import type { SelectTriggerState } from './types.js';

	const SELECTED_DELAY = 400;

	const stateAttributesMapping: StateAttributesMapping<SelectTriggerState> = {
		...pressableTriggerOpenStateMapping,
		...fieldValidityMapping,
		popupSide: (side: Side | null) =>
			side ? { [SelectTriggerDataAttributes.popupSide]: side } : null,
		value: () => null,
	};
</script>

<script lang="ts">
	import { ownerDocument } from '../base/utils/owner.js';
	import { useTimeout } from '../base/utils/useTimeout.js';
	import { useSelectRootContext } from '../base/react/select/root/SelectRootContext.js';
	import { useFieldRootContext } from '../base/react/internals/field-root-context/FieldRootContext.svelte.js';
	import { useSetFieldFocused } from '../base/react/internals/field-root-context/useSetFieldFocused.svelte.js';
	import { useLabelableContext } from '../base/react/internals/labelable-provider/LabelableContext.js';
	import { isMouseWithinBounds } from '../base/react/utils/getPseudoElementBounds.js';
	import {
		contains,
		getFloatingFocusElement,
	} from '../base/react/floating-ui-react/utils/element.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { useLabelableId } from '../base/react/internals/labelable-provider/useLabelableId.svelte.js';
	import { resolveAriaLabelledBy } from '../base/react/utils/resolveAriaLabelledBy.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { SelectTriggerProps } from './types.js';

	/**
	 * A button that opens the select popup.
	 * Renders a `<button>` element.
	 *
	 * Documentation: [Base UI Select](https://base-ui.com/react/components/select)
	 */
	let {
		render,
		class: className,
		id: idProp,
		disabled: disabledProp = false,
		nativeButton = true,
		style,
		ref = $bindable(null),
		children,
		...elementProps
	}: SelectTriggerProps = $props();

	const uid = $props.id();

	const field = useFieldRootContext();
	const { setTouched, validation } = field;
	const labelable = useLabelableContext();
	const store = useSelectRootContext();
	const readOnly = $derived(store.useState('readOnly'));
	const required = $derived(store.useState('required'));
	const selectDisabled = $derived(store.useState('disabled'));
	const disabled = $derived(field.disabled || selectDisabled || disabledProp);

	const open = $derived(store.useState('open'));
	const mounted = $derived(store.useState('mounted'));
	const value = $derived(store.useState('value'));
	const triggerProps = $derived(store.useState('triggerProps'));
	const positionerElement = $derived(store.useState('positionerElement'));
	const listElement = $derived(store.useState('listElement'));
	const popupSideValue = $derived(store.useState('popupSide'));
	const rootId = $derived(store.useState('id'));
	const selectLabelId = $derived(store.useState('labelId'));
	const hasSelectedValue = $derived(store.useState('hasSelectedValue'));
	const popupSide = $derived(mounted && positionerElement ? popupSideValue : null);

	const id = $derived(idProp ?? rootId);
	const ariaLabelledBy = $derived(resolveAriaLabelledBy(labelable.labelId, selectLabelId));

	useLabelableId(() => ({ id: idProp }), uid);

	const positionerRef = {
		get current() {
			return store.state.positionerElement;
		},
	};

	const triggerRef: { current: HTMLElement | null } = { current: null };
	const setFocused = useSetFieldFocused(() => disabled, triggerRef);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const setTriggerElement = store.useStateSetter('triggerElement');

	const timeoutFocus = useTimeout();
	const timeoutMouseDown = useTimeout();
	const selectedDelayTimeout = useTimeout();

	$effect(() => {
		if (open) {
			// A mousedown on the trigger can open the popup under the cursor. Keep mouseup selection
			// disabled briefly so releasing over either the selected item or a neighboring item doesn't
			// commit an accidental selection. SelectItem can still opt into unselected mouseup sooner
			// after a real drag over the item.
			selectedDelayTimeout.start(SELECTED_DELAY, () => {
				store.context.selectionRef.current.allowUnselectedMouseUp = true;
				store.context.selectionRef.current.allowSelectedMouseUp = true;
			});

			return () => {
				selectedDelayTimeout.clear();
			};
		}

		store.context.selectionRef.current = {
			allowSelectedMouseUp: false,
			allowUnselectedMouseUp: false,
			dragY: 0,
		};

		timeoutMouseDown.clear();

		return undefined;
	});

	const triggerElementProps = $derived.by(() => {
		const mergedProps = mergeProps(
			triggerProps,
			{
				id,
				role: 'combobox',
				'aria-expanded': open,
				'aria-haspopup': 'listbox',
				'aria-controls': open
					? (listElement?.id ?? getFloatingFocusElement(positionerElement)?.id)
					: undefined,
				'aria-labelledby': ariaLabelledBy,
				'aria-readonly': readOnly || undefined,
				'aria-required': required || undefined,
				tabindex: disabled ? -1 : 0,
				onfocus(event: FocusEvent) {
					setFocused(true);

					// The popup element shouldn't obscure the focused trigger.
					if (store.state.open && store.context.alignItemWithTriggerActiveRef.current) {
						store.context.setOpen(false, createChangeEventDetails(REASONS.none, event));
					}

					// Saves a re-render on initial click: `forceMount === true` mounts
					// the items before `open === true`. We could sync those cycles better
					// without a timeout, but this is enough for now.
					timeoutFocus.start(0, () => {
						store.set('forceMount', true);
					});
				},
				onblur(event: FocusEvent) {
					// If focus is moving into the popup, don't count it as a blur.
					if (contains(store.state.positionerElement, event.relatedTarget as Element | null)) {
						return;
					}

					setTouched(true);
					setFocused(false);

					if (field.validationMode === 'onBlur') {
						validation.commit(store.state.value);
					}
				},
				onmousedown(event: MouseEvent) {
					if (store.state.open) {
						return;
					}

					const doc = ownerDocument(event.currentTarget as Element);

					function handleMouseUp(mouseEvent: MouseEvent) {
						if (!triggerRef.current) {
							return;
						}

						const mouseUpTarget = mouseEvent.target as Element | null;

						// Don't treat the release as an outside press when it lands on the trigger or inside
						// the popup positioner (or their children).
						if (
							contains(triggerRef.current, mouseUpTarget) ||
							contains(positionerRef.current, mouseUpTarget)
						) {
							return;
						}

						if (isMouseWithinBounds(mouseEvent, triggerRef.current)) {
							return;
						}

						store.context.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, mouseEvent));
					}

					// Firefox can fire this upon mousedown
					timeoutMouseDown.start(0, () => {
						doc.addEventListener('mouseup', handleMouseUp, { once: true });
					});
				},
			},
			elementProps,
			getButtonProps,
		);
		const validationProps = validation.getValidationProps(disabled, mergedProps);

		// ensure nested useButton does not overwrite the combobox role:
		// <Toolbar.Button render={<Select.Trigger />} />
		validationProps.role = 'combobox';
		return validationProps;
	});

	const triggerState: SelectTriggerState = $derived({
		...field.state,
		open,
		disabled,
		value,
		readOnly,
		popupSide,
		placeholder: !hasSelectedValue,
	});
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	state={triggerState}
	bind:ref
	refs={[triggerRef, buttonRef, setTriggerElement]}
	{stateAttributesMapping}
	props={triggerElementProps}
	{children}
/>
