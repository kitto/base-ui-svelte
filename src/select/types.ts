// Public types for Select, following Base UI 1.9's `Select.*.Props` and `Select.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { InteractionType } from '../base/utils/useEnhancedClickHandler.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type {
	NativeButtonProps,
	NonNativeButtonProps,
	Orientation,
} from '../base/react/internals/types.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { Group, ItemLabel } from '../base/react/internals/resolveValueLabel.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

type SelectInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? readonly Value[]
	: Value;

type SelectOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? Value[]
	: Value;

export interface SelectRootProps<Value, Multiple extends boolean | undefined = false> {
	children?: Snippet | undefined;
	/**
	 * The hidden input element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the hidden input.
	 * Useful when the select is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * Provides a hint to the browser for autofill.
	 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete
	 */
	autoComplete?: string | undefined;
	/**
	 * The id of the Select.
	 */
	id?: string | undefined;
	/**
	 * Whether the user must choose a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the user should be unable to choose a different option from the select popup.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether multiple items can be selected.
	 * @default false
	 */
	multiple?: Multiple | undefined;
	/**
	 * Whether moving the pointer over items should highlight them.
	 * Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
	 * @default true
	 */
	highlightItemOnHover?: boolean | undefined;
	/**
	 * Whether the select popup is initially open.
	 *
	 * To render a controlled select popup, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Event handler called when the select popup is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: SelectRootOpenChangeEventDetails) => void)
		| undefined;
	/**
	 * Event handler called after any animations complete when the select popup is opened or closed.
	 */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Whether the select popup is currently open.
	 */
	open?: boolean | undefined;
	/**
	 * Determines if the select enters a modal state when open.
	 * - `true`: user interaction is limited to the select: document page scroll is locked and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 *
	 * On touch devices, a `true` modal blocks outside taps but leaves the page scrollable unless the popup spans nearly the full viewport width, matching native iOS behavior.
	 * @default true
	 */
	modal?: boolean | undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the select after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the select completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the select imperatively when called.
	 */
	actionsRef?: { current: SelectRootActions | null } | undefined;
	/**
	 * Data structure of the items rendered in the select popup.
	 * When specified, `<Select.Value>` renders the label of the selected item instead of the raw value.
	 * A label is text, or a snippet `<Select.Value>` renders.
	 */
	items?:
		| Record<string, ItemLabel>
		| ReadonlyArray<{ label: ItemLabel; value: any }>
		| ReadonlyArray<Group<any>>
		| undefined;
	/**
	 * When the item values are objects (`<Select.Item value={object}>`), this function converts the object value to a string representation for display in the trigger.
	 * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
	 */
	itemToStringLabel?: ((itemValue: Value) => string) | undefined;
	/**
	 * When the item values are objects (`<Select.Item value={object}>`), this function converts the object value to a string representation for form submission.
	 * If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop.
	 */
	itemToStringValue?: ((itemValue: Value) => string) | undefined;
	/**
	 * Custom comparison logic used to determine if a select item value matches the current selected value. Useful when item values are objects without matching referentially.
	 * Defaults to `Object.is` comparison.
	 */
	isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
	/**
	 * The uncontrolled value of the select when it's initially rendered.
	 *
	 * To render a controlled select, use the `value` prop instead.
	 */
	defaultValue?: SelectInputValue<Value, Multiple> | null | undefined;
	/**
	 * The value of the select. Use when controlled. Bindable.
	 */
	value?: SelectInputValue<Value, Multiple> | null | undefined;
	/**
	 * Event handler called when the value of the select changes.
	 */
	onValueChange?:
		| ((
				value: SelectOutputValue<Value, Multiple> | (Multiple extends true ? never : null),
				eventDetails: SelectRootChangeEventDetails,
		  ) => void)
		| undefined;
}

export interface SelectRootState {}

export interface SelectRootActions {
	unmount: () => void;
	close: () => void;
}

export type SelectRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.windowResize
	| typeof REASONS.itemPress
	| typeof REASONS.focusOut
	| typeof REASONS.listNavigation
	| typeof REASONS.cancelOpen
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type SelectRootOpenChangeEventDetails = SelectRootChangeEventDetails & {
	/** Prevents the popup from unmounting until the `unmount` action is called. */
	preventUnmountOnClose: () => void;
};

export type SelectRootChangeEventDetails = BaseUIChangeEventDetails<SelectRootChangeEventReason>;

export type SelectLabelState = FieldRootState;

export interface SelectLabelProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<SelectLabelState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectTriggerState extends FieldRootState {
	/**
	 * Whether the select popup is currently open.
	 */
	open: boolean;
	/**
	 * Whether the select popup is readonly.
	 */
	readOnly: boolean;
	/**
	 * Indicates which side the corresponding popup is positioned relative to its anchor.
	 */
	popupSide: Side | null;
	/**
	 * The value of the currently selected item.
	 */
	value: any;
	/**
	 * Whether the select doesn't have a value.
	 */
	placeholder: boolean;
}

export interface SelectTriggerProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<SelectTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled?: boolean | undefined;
}

export interface SelectValueState {
	/**
	 * The value of the currently selected item.
	 */
	value: any;
	/**
	 * Whether the placeholder is being displayed.
	 */
	placeholder: boolean;
}

export interface SelectValueProps
	extends
		Omit<ElementAttributes<HTMLSpanElement>, 'placeholder'>,
		BaseUIComponentProps<SelectValueState, HTMLSpanElement> {
	/**
	 * A snippet that receives the selected value, to format it.
	 * Treat the value as read-only: in `multiple` mode it may be a shared frozen array
	 * when nothing is selected.
	 */
	children?: Snippet<[value: any]> | undefined;
	/**
	 * The placeholder value to display when no value is selected: text or a snippet.
	 * This is overridden by `children` if specified, or by a null item's label in `items`.
	 */
	placeholder?: string | Snippet | undefined;
}

export interface SelectIconState {
	/**
	 * Whether the select popup is currently open.
	 */
	open: boolean;
}

export interface SelectIconProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<SelectIconState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

export interface SelectPortalState {}

export interface SelectPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectPortalState, HTMLDivElement> {
	/**
	 * A parent element to render the portal element into.
	 */
	container?:
		| HTMLElement
		| ShadowRoot
		| { current: HTMLElement | ShadowRoot | null }
		| null
		| undefined;
	children?: Snippet | undefined;
}

export interface SelectBackdropState {
	/**
	 * Whether the component is open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface SelectBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectBackdropState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectPositionerState {
	/**
	 * Whether the component is open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side | 'none';
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the anchor element is hidden.
	 */
	anchorHidden: boolean;
}

export interface SelectPositionerProps
	extends
		UseAnchorPositioningSharedParameters,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectPositionerState, HTMLDivElement> {
	/**
	 * Whether the positioner overlaps the trigger so the selected item's text is aligned with the trigger's value text. This only applies to mouse input and is automatically disabled if there is not enough space.
	 * @default true
	 */
	alignItemWithTrigger?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface SelectPopupState {
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side | 'none';
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the component is open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface SelectPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectPopupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Determines the element to focus when the select popup is closed.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 */
	finalFocus?:
		| boolean
		| { current: HTMLElement | null }
		| ((closeType: InteractionType) => boolean | HTMLElement | null | void)
		| undefined;
}

export interface SelectListState {}

export interface SelectListProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<SelectListState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectItemState {
	/**
	 * Whether the item should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the item is selected.
	 */
	selected: boolean;
	/**
	 * Whether the item is highlighted.
	 */
	highlighted: boolean;
}

export interface SelectItemProps
	extends
		NonNativeButtonProps,
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<SelectItemState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * A unique value that identifies this select item.
	 * @default null
	 */
	value?: any;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Specifies the text label to use when the item is matched during keyboard text navigation.
	 *
	 * Defaults to the item text content if not provided.
	 */
	label?: string | undefined;
}

export interface SelectItemIndicatorState {
	/**
	 * Whether the item is selected.
	 */
	selected: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface SelectItemIndicatorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<SelectItemIndicatorState, HTMLSpanElement> {
	children?: Snippet | undefined;
	/**
	 * Whether to keep the HTML element in the DOM when the item is not selected.
	 */
	keepMounted?: boolean | undefined;
}

export interface SelectItemTextState {}

export interface SelectItemTextProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectItemTextState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectArrowState {
	/**
	 * Whether the select popup is currently open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side | 'none';
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the arrow cannot be centered on the anchor.
	 */
	uncentered: boolean;
}

export interface SelectArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectScrollArrowState {
	/**
	 * The direction of the element.
	 */
	direction: 'up' | 'down';
	/**
	 * Whether the element is visible.
	 */
	visible: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side | 'none';
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface SelectScrollArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectScrollArrowState, HTMLDivElement> {
	direction: 'up' | 'down';
	/**
	 * Whether to keep the HTML element in the DOM while the select popup is not scrollable.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface SelectScrollUpArrowState extends SelectScrollArrowState {}

export interface SelectScrollUpArrowProps extends Omit<SelectScrollArrowProps, 'direction'> {}

export interface SelectScrollDownArrowState extends SelectScrollArrowState {}

export interface SelectScrollDownArrowProps extends Omit<SelectScrollArrowProps, 'direction'> {}

export interface SelectGroupState {}

export interface SelectGroupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectGroupLabelState {}

export interface SelectGroupLabelProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectGroupLabelState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface SelectSeparatorState {
	/**
	 * The orientation of the separator.
	 */
	orientation: Orientation;
}

export interface SelectSeparatorProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<SelectSeparatorState, HTMLDivElement> {
	/**
	 * The orientation of the separator.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
	children?: Snippet | undefined;
}

export type { SelectStore as SelectContext } from '../base/react/select/store.js';
