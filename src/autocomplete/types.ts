// Public types for Autocomplete, following Base UI 1.9's `Autocomplete.*.Props` and
// `Autocomplete.*.State`. Most parts are Combobox parts under another name, as in Base UI.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { Side } from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { FieldRootState } from '../base/react/field/root/FieldRoot.js';
import type {
	NativeButtonProps,
	NonNativeButtonProps,
	Orientation,
} from '../base/react/internals/types.js';
import type { Group } from '../base/react/internals/resolveValueLabel.js';
import type {
	AriaCombobox,
	AriaComboboxState,
} from '../base/react/combobox/root/AriaCombobox.types.js';

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

export interface AutocompleteRootState extends AriaComboboxState {}

export interface AutocompleteRootActions {
	unmount: () => void;
	close: () => void;
}

export type AutocompleteRootChangeEventReason = AriaCombobox.ChangeEventReason;
export type AutocompleteRootChangeEventDetails = AriaCombobox.ChangeEventDetails;
export type AutocompleteRootOpenChangeEventDetails = AriaCombobox.OpenChangeEventDetails;

export type AutocompleteRootHighlightEventReason = AriaCombobox.HighlightEventReason;
export type AutocompleteRootHighlightEventDetails = AriaCombobox.HighlightEventDetails;

export type AutocompleteRootProps<ItemValue = any> = Omit<
	AriaCombobox.Props<ItemValue, 'none'>,
	| 'selectionMode'
	| 'selectedValue'
	| 'defaultSelectedValue'
	| 'onSelectedValueChange'
	| 'onSelectedValueCommit'
	| 'onInputValueCommit'
	| 'fillInputOnItemPress'
	| 'itemToStringValue'
	| 'isItemEqualToValue'
	| 'filterQuery'
	// Different names
	| 'inputValue' // value
	| 'defaultInputValue' // defaultValue
	| 'onInputValueChange' // onValueChange
	| 'autoComplete' // mode
	| 'formAutoComplete'
	| 'itemToStringLabel' // itemToStringValue
	// Custom JSDoc
	| 'inline'
	| 'autoHighlight'
	| 'keepHighlight'
	| 'highlightItemOnHover'
	| 'actionsRef'
	| 'onOpenChange'
	| 'openOnInputClick'
	| 'form'
	| 'items'
	| 'filteredItems'
	| 'filter'
	| 'onItemHighlighted'
> & {
	/**
	 * Identifies the form that owns the internal input.
	 * Useful when the autocomplete is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * The items to be displayed in the list.
	 * Can be either a flat array of items or an array of groups with items.
	 * Nullish entries are not supported: remove them from the data before passing it.
	 */
	items?: readonly ItemValue[] | readonly Group<ItemValue>[] | undefined;
	/**
	 * Filtered items to display in the list.
	 * When provided, the list uses these items instead of filtering the `items` prop internally.
	 * When `items` is also provided, this array must preserve its flat or grouped structure.
	 * Nullish entries are not supported, as in `items`.
	 * Use when you want to control filtering logic externally with the `useFilter()` hook.
	 */
	filteredItems?: readonly ItemValue[] | readonly Group<ItemValue>[] | undefined;
	/**
	 * Filter function used to match items against the input query.
	 */
	filter?: AriaCombobox.Props<ItemValue, 'none'>['filter'] | undefined;
	/**
	 * Controls how the autocomplete behaves with respect to list filtering and inline autocompletion.
	 * - `list` (default): items are dynamically filtered based on the input value. The input value does not change based on the active item.
	 * - `both`: items are dynamically filtered based on the input value, which will temporarily change based on the active item (inline autocompletion).
	 * - `inline`: items are static (not filtered), and the input value will temporarily change based on the active item (inline autocompletion).
	 * - `none`: items are static (not filtered), and the input value will not change based on the active item.
	 * @default 'list'
	 */
	mode?: 'list' | 'both' | 'inline' | 'none' | undefined;
	/**
	 * Whether the list is rendered inline without using the component's own popup.
	 *
	 * Specify `open` unconditionally in conjunction with this prop so the list is considered
	 * visible: `<Autocomplete.Root inline open>`
	 * @default false
	 */
	inline?: boolean | undefined;
	/**
	 * Whether the first matching item is highlighted automatically.
	 * - `true`: highlight after the user types and keep the highlight while the query changes.
	 * - `'always'`: always highlight the first item.
	 * @default false
	 */
	autoHighlight?: boolean | 'always' | undefined;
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
	 * The uncontrolled input value of the autocomplete when it's initially rendered.
	 *
	 * To render a controlled autocomplete, use the `value` prop instead.
	 */
	defaultValue?: string | number | readonly string[] | undefined;
	/**
	 * The input value of the autocomplete. Use when controlled. Bindable.
	 */
	value?: string | number | readonly string[] | undefined;
	/**
	 * Event handler called when the input value of the autocomplete changes.
	 */
	onValueChange?:
		| ((value: string, eventDetails: AutocompleteRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether clicking an item should submit the autocomplete's owning form.
	 * By default, clicking an item via a pointer or <kbd>Enter</kbd> key does not submit the owning form.
	 * Useful when the autocomplete is used as a single-field form search input.
	 * @default false
	 */
	submitOnItemClick?: boolean | undefined;
	/**
	 * When the item values are objects (`<Autocomplete.Item value={object}>`), this function converts the object value to a string representation for both display in the input and form submission.
	 * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
	 */
	itemToStringValue?: ((itemValue: ItemValue) => string) | undefined;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the autocomplete after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the autocomplete completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the autocomplete imperatively when called.
	 */
	actionsRef?: { current: AutocompleteRootActions | null } | undefined;
	/**
	 * Event handler called when the popup is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: AutocompleteRootOpenChangeEventDetails) => void)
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
				highlightedValue: ItemValue | undefined,
				eventDetails: AutocompleteRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/**
	 * Whether the popup opens when clicking the input.
	 * @default false
	 */
	openOnInputClick?: boolean | undefined;
};

export interface AutocompleteValueState {}

export interface AutocompleteValueProps {
	/**
	 * Content to render in place of the input value: a snippet, which receives the input value.
	 */
	children?: Snippet<[value: string]> | undefined;
}

export interface AutocompleteTriggerState extends FieldRootState {
	/**
	 * Whether the corresponding popup is open.
	 */
	open: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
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

export interface AutocompleteTriggerProps
	extends
		NativeButtonProps,
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<AutocompleteTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface AutocompleteInputGroupState extends FieldRootState {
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
}

export interface AutocompleteInputGroupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<AutocompleteInputGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface AutocompleteItemState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the item is highlighted.
	 */
	highlighted: boolean;
}

export interface AutocompleteItemProps
	extends
		NonNativeButtonProps,
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<AutocompleteItemState, HTMLElement> {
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

export interface AutocompleteSeparatorState {
	/**
	 * The orientation of the separator.
	 */
	orientation: Orientation;
}

export interface AutocompleteSeparatorProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<AutocompleteSeparatorState, HTMLDivElement> {
	/**
	 * The orientation of the separator.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
}

export type {
	ComboboxInputProps as AutocompleteInputProps,
	ComboboxInputState as AutocompleteInputState,
	ComboboxIconProps as AutocompleteIconProps,
	ComboboxIconState as AutocompleteIconState,
	ComboboxClearProps as AutocompleteClearProps,
	ComboboxClearState as AutocompleteClearState,
	ComboboxPopupProps as AutocompletePopupProps,
	ComboboxPopupState as AutocompletePopupState,
	ComboboxPositionerProps as AutocompletePositionerProps,
	ComboboxPositionerState as AutocompletePositionerState,
	ComboboxListProps as AutocompleteListProps,
	ComboboxListState as AutocompleteListState,
	ComboboxRowProps as AutocompleteRowProps,
	ComboboxRowState as AutocompleteRowState,
	ComboboxArrowProps as AutocompleteArrowProps,
	ComboboxArrowState as AutocompleteArrowState,
	ComboboxBackdropProps as AutocompleteBackdropProps,
	ComboboxBackdropState as AutocompleteBackdropState,
	ComboboxPortalProps as AutocompletePortalProps,
	ComboboxPortalState as AutocompletePortalState,
	ComboboxGroupProps as AutocompleteGroupProps,
	ComboboxGroupState as AutocompleteGroupState,
	ComboboxGroupLabelProps as AutocompleteGroupLabelProps,
	ComboboxGroupLabelState as AutocompleteGroupLabelState,
	ComboboxEmptyProps as AutocompleteEmptyProps,
	ComboboxEmptyState as AutocompleteEmptyState,
	ComboboxStatusProps as AutocompleteStatusProps,
	ComboboxStatusState as AutocompleteStatusState,
	ComboboxCollectionState as AutocompleteCollectionState,
	ComboboxCollectionProps as AutocompleteCollectionProps,
} from '../combobox/types.js';
