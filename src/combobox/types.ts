// Public types for Combobox, following Base UI 1.9's `Combobox.*.Props` and `Combobox.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from 'svelte/elements';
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
import type {
	AriaCombobox,
	AriaComboboxState,
} from '../base/react/combobox/root/AriaCombobox.types.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

type ModeFromMultiple<Multiple extends boolean | undefined> = Multiple extends true
	? 'multiple'
	: 'single';

type ComboboxInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? readonly Value[]
	: Value;

type ComboboxOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? Value[]
	: Value;

export type ComboboxRootProps<
	Value,
	Multiple extends boolean | undefined = false,
	Item = Value,
> = Omit<
	AriaCombobox.Props<Value, ModeFromMultiple<Multiple>, Item>,
	| 'fillInputOnItemPress'
	| 'autoComplete'
	| 'formAutoComplete'
	| 'submitOnItemClick'
	| 'autoHighlight'
	| 'keepHighlight'
	| 'highlightItemOnHover'
	| 'itemToStringLabel'
	| 'itemToStringValue'
	| 'isItemEqualToValue'
	| 'filterQuery'
	| 'onSelectedValueCommit'
	| 'onInputValueCommit'
	// Different names
	| 'selectionMode'
	| 'defaultSelectedValue'
	| 'selectedValue'
	| 'onSelectedValueChange'
	// Custom JSDoc
	| 'actionsRef'
	| 'onOpenChange'
	| 'onInputValueChange'
	| 'onItemHighlighted'
> & {
	/**
	 * Whether multiple items can be selected.
	 * @default false
	 */
	multiple?: Multiple | undefined;
	/**
	 * Provides a hint to the browser for autofill.
	 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete
	 */
	autoComplete?: string | undefined;
	/**
	 * Whether the first matching item is highlighted automatically while filtering.
	 * @default false
	 */
	autoHighlight?: boolean | undefined;
	/**
	 * Whether the highlighted item should be preserved when the pointer leaves the list.
	 * @default false
	 */
	keepHighlight?: boolean | undefined;
	/**
	 * Whether moving the pointer over items should highlight them.
	 * Disabling this prop allows CSS `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
	 * @default true
	 */
	highlightItemOnHover?: boolean | undefined;
	/**
	 * Whether clicking an item should submit the owning form.
	 * @default false
	 */
	submitOnItemClick?: boolean | undefined;
	/**
	 * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for display in the input.
	 * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
	 * With a `createItems()` collection, this receives the derived value, and the collection's
	 * `getLabel` takes precedence for values it can resolve.
	 */
	itemToStringLabel?: ((itemValue: Value) => string) | undefined;
	/**
	 * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for form submission.
	 * If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop.
	 * With a `createItems()` collection, this receives the derived value.
	 */
	itemToStringValue?: ((itemValue: Value) => string) | undefined;
	/**
	 * Custom comparison logic used to determine if a combobox item value matches the current selected value. Useful when item values are objects without matching referentially.
	 * With a `createItems()` collection, both arguments are derived values.
	 * Defaults to `Object.is` comparison.
	 */
	isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
	/**
	 * The uncontrolled selected value of the combobox when it's initially rendered.
	 *
	 * To render a controlled combobox, use the `value` prop instead.
	 */
	defaultValue?: ComboboxInputValue<Value, Multiple> | null | undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the combobox after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the combobox completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the combobox imperatively when called.
	 */
	actionsRef?: { current: ComboboxRootActions | null } | undefined;
	/**
	 * Event handler called when the popup is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: ComboboxRootOpenChangeEventDetails) => void)
		| undefined;
	/**
	 * Event handler called when the input value changes.
	 */
	onInputValueChange?:
		| ((inputValue: string, eventDetails: ComboboxRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Callback fired when an item is highlighted or unhighlighted.
	 * Receives the highlighted item value (or `undefined` if no item is highlighted) and event details with a `reason` property describing why the highlight changed.
	 * The `reason` can be:
	 * - `'keyboard'`: the highlight changed due to keyboard navigation.
	 * - `'pointer'`: the highlight changed due to pointer hovering. The event may be a `MouseEvent`
	 *   rather than a `PointerEvent`.
	 * - `'none'`: the highlight changed for another reason, such as typing, `autoHighlight`, the
	 *   item list changing, or the popup opening or closing.
	 */
	onItemHighlighted?:
		| ((
				highlightedValue: Value | undefined,
				eventDetails: ComboboxRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/**
	 * The selected value of the combobox. Use when controlled. Bindable.
	 */
	value?: ComboboxInputValue<Value, Multiple> | null | undefined;
	/**
	 * Event handler called when the selected value of the combobox changes.
	 */
	onValueChange?:
		| ((
				value: ComboboxOutputValue<Value, Multiple> | (Multiple extends true ? never : null),
				eventDetails: ComboboxRootChangeEventDetails,
		  ) => void)
		| undefined;
};

export interface ComboboxRootState extends AriaComboboxState {}

export type ComboboxRootActions = AriaCombobox.Actions;

export type ComboboxRootOpenChangeEventDetails = AriaCombobox.OpenChangeEventDetails;

export type ComboboxRootChangeEventReason = AriaCombobox.ChangeEventReason;
export type ComboboxRootChangeEventDetails = AriaCombobox.ChangeEventDetails;

export type ComboboxRootHighlightEventReason = AriaCombobox.HighlightEventReason;
export type ComboboxRootHighlightEventDetails = AriaCombobox.HighlightEventDetails;

export type ComboboxLabelState = FieldRootState;

export interface ComboboxLabelProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<ComboboxLabelState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxInputGroupState extends FieldRootState {
	/**
	 * Whether the corresponding popup is open.
	 */
	open: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the component should ignore user edits.
	 */
	readOnly: boolean;
	/**
	 * Indicates which side the corresponding popup is positioned relative to its anchor.
	 */
	popupSide: Side | null;
	/**
	 * Present when the corresponding items list is empty.
	 */
	listEmpty: boolean;
	/**
	 * Whether the combobox doesn't have a value.
	 */
	placeholder: boolean;
}

export interface ComboboxInputGroupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxInputGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxInputState extends FieldRootState {
	/**
	 * Whether the corresponding popup is open.
	 */
	open: boolean;
	/**
	 * Indicates which side the corresponding popup is positioned relative to its anchor.
	 */
	popupSide: Side | null;
	/**
	 * Present when the corresponding items list is empty.
	 */
	listEmpty: boolean;
	/**
	 * Whether the component should ignore user edits.
	 */
	readOnly: boolean;
}

export interface ComboboxInputProps
	extends
		Omit<HTMLInputAttributes, 'class' | 'style' | 'children' | 'disabled' | 'value'>,
		BaseUIComponentProps<ComboboxInputState, HTMLInputElement> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** Unused: an `<input>` has no content. Accepted for a `render` snippet that renders one. */
	children?: Snippet | undefined;
}

export interface ComboboxTriggerState extends FieldRootState {
	/**
	 * Whether the corresponding popup is open.
	 */
	open: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the component should ignore user edits.
	 */
	readOnly: boolean;
	/**
	 * Indicates which side the corresponding popup is positioned relative to its anchor.
	 */
	popupSide: Side | null;
	/**
	 * Present when the corresponding items list is empty.
	 */
	listEmpty: boolean;
	/**
	 * Whether the combobox doesn't have a value.
	 */
	placeholder: boolean;
}

export interface ComboboxTriggerProps
	extends
		NativeButtonProps,
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<ComboboxTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface ComboboxIconState {}

export interface ComboboxIconProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<ComboboxIconState, HTMLSpanElement> {
	children?: Snippet | undefined;
}

export interface ComboboxClearState {
	/**
	 * Whether the popup is open.
	 */
	open: boolean;
	/**
	 * Whether the button is disabled.
	 */
	disabled: boolean;
	/**
	 * Whether the button is visible.
	 */
	visible: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface ComboboxClearProps
	extends
		NativeButtonProps,
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<ComboboxClearState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the component should remain mounted in the DOM when not visible.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

export interface ComboboxValueState {}

export interface ComboboxValueProps {
	/**
	 * A snippet that receives the selected value, to format it.
	 */
	children?: Snippet<[selectedValue: any]> | undefined;
	/**
	 * The placeholder value to display when no value is selected: text or a snippet.
	 * This is overridden by `children` if specified, or by a null item's label in `items`.
	 */
	placeholder?: string | Snippet | undefined;
}

export interface ComboboxChipsState {}

export interface ComboboxChipsProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxChipsState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxChipState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
}

export interface ComboboxChipProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxChipState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxChipRemoveState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
}

export interface ComboboxChipRemoveProps
	extends
		NativeButtonProps,
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<ComboboxChipRemoveState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface ComboboxPortalState {}

export interface ComboboxPortalProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxPortalState, HTMLDivElement> {
	/**
	 * Whether to keep the portal mounted in the DOM while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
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

export interface ComboboxBackdropState {
	/**
	 * Whether the popup is open.
	 */
	open: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface ComboboxBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxBackdropState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxPositionerState {
	/**
	 * Whether the component is open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side;
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the anchor element is hidden.
	 */
	anchorHidden: boolean;
	/**
	 * Whether there are no items to display.
	 */
	empty: boolean;
}

export interface ComboboxPositionerProps
	extends
		UseAnchorPositioningSharedParameters,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxPositionerState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxPopupState {
	/**
	 * Whether the component is open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side;
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the anchor element is hidden.
	 */
	anchorHidden: boolean;
	/**
	 * Whether there are no items to display.
	 */
	empty: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface ComboboxPopupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxPopupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Determines the element to focus when the popup is opened.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - `{ current }`: Move focus to the ref element.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 */
	initialFocus?:
		| boolean
		| { current: HTMLElement | null }
		| ((openType: InteractionType) => void | boolean | HTMLElement | null)
		| undefined;
	/**
	 * Determines the element to focus when the popup is closed.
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
		| ((closeType: InteractionType) => void | boolean | HTMLElement | null)
		| undefined;
}

export interface ComboboxArrowState {
	/**
	 * Whether the popup is open.
	 */
	open: boolean;
	/**
	 * The side of the anchor the component is placed on.
	 */
	side: Side;
	/**
	 * The alignment of the component relative to the anchor.
	 */
	align: Align;
	/**
	 * Whether the arrow cannot be centered on the anchor.
	 */
	uncentered: boolean;
}

export interface ComboboxArrowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxListState {
	/**
	 * Whether the list is empty.
	 */
	empty: boolean;
}

export interface ComboboxListProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxListState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Svelte: the "closed template" form of Base UI's function child. Renders once per filtered item,
	 * like `Combobox.Collection`.
	 */
	item?: Snippet<[item: any, index: number]> | undefined;
}

export interface ComboboxStatusState {}

export interface ComboboxStatusProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxStatusState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxEmptyState {}

export interface ComboboxEmptyProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxEmptyState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxItemState {
	/**
	 * Whether the component should ignore user interaction.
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

export interface ComboboxItemProps
	extends
		NonNativeButtonProps,
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<ComboboxItemState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * The index of the item in the list. Improves performance when specified by avoiding the need to calculate the index automatically from the DOM.
	 */
	index?: number | undefined;
	/**
	 * A unique value that identifies this item.
	 * @default null
	 */
	value?: any;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface ComboboxItemIndicatorState {
	/**
	 * Whether the item is selected.
	 */
	selected: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface ComboboxItemIndicatorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<ComboboxItemIndicatorState, HTMLSpanElement> {
	children?: Snippet | undefined;
	/**
	 * Whether to keep the HTML element in the DOM when the item is not selected.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

export interface ComboboxSeparatorState {
	/**
	 * The orientation of the separator.
	 */
	orientation: Orientation;
}

export interface ComboboxSeparatorProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxSeparatorState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * The orientation of the separator.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
}

export interface ComboboxGroupState {}

export interface ComboboxGroupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/**
	 * Items to be rendered within this group.
	 * When provided, child `Collection` components will use these items.
	 */
	items?: readonly any[] | undefined;
}

export interface ComboboxGroupLabelState {}

export interface ComboboxGroupLabelProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxGroupLabelState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxRowState {}

export interface ComboboxRowProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<ComboboxRowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ComboboxCollectionState {}

export interface ComboboxCollectionProps {
	/** Rendered once per item, with the item and its index. */
	children: Snippet<[item: any, index: number]>;
}

export type { ComboboxStore as ComboboxContext } from '../base/react/combobox/store.js';
