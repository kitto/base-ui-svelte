// Ported from mui/base-ui packages/react/src/combobox/root/AriaCombobox.tsx @ v1.9.0 (types)
// Svelte: the component lives in AriaCombobox.svelte; its prop and namespace types live here so
// the store, the parts and the public roots can import them without importing the component.
import type { Snippet } from 'svelte';
import type {
	BaseUIChangeEventDetails,
	BaseUIHighlightEventDetails,
} from '../../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../../internals/reasons.js';
import type { Group } from '../../internals/resolveValueLabel.js';
import type { ComboboxItemCollection } from '../items/itemCollection.js';

export type SelectionMode = 'single' | 'multiple' | 'none';

type ComboboxItemValueType<ItemValue, Mode extends SelectionMode> = Mode extends 'multiple'
	? ItemValue[]
	: ItemValue;

type InputValue = string | number | readonly string[] | undefined | null;

export interface ComboboxRootProps<ItemValue, Item = ItemValue> {
	children?: Snippet | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the internal input.
	 * Useful when the combobox is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * The id of the component.
	 */
	id?: string | undefined;
	/**
	 * Whether the user must choose a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the user should be unable to choose a different option from the popup.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the popup is initially open.
	 *
	 * To render a controlled popup, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Whether the popup is currently open. Use when controlled.
	 */
	open?: boolean | undefined;
	/**
	 * Event handler called when the popup is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: AriaCombobox.OpenChangeEventDetails) => void)
		| undefined;
	/**
	 * Event handler called after any animations complete when the popup is opened or closed.
	 */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Whether the popup opens when clicking the input.
	 * @default true
	 */
	openOnInputClick?: boolean | undefined;
	/**
	 * Whether the first matching item is highlighted automatically.
	 * - `false`: do not highlight automatically.
	 * - `true`: highlight after the user types and keep the highlight while the query changes.
	 * - `'always'`: highlight the first item as soon as the list opens.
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
	 * Whether to loop keyboard focus back to the input when the end of the list is reached while using the arrow keys. The first item can then be reached by pressing <kbd>ArrowDown</kbd> again from the input, or the last item can be reached by pressing <kbd>ArrowUp</kbd> from the input.
	 * The input is always included in the focus loop per [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
	 * When disabled, focus does not move when on the last element and the user presses <kbd>ArrowDown</kbd>, or when on the first element and the user presses <kbd>ArrowUp</kbd>.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	/**
	 * The input value of the combobox. Use when controlled.
	 */
	inputValue?: InputValue;
	/**
	 * Callback fired when the input value of the combobox changes.
	 */
	onInputValueChange?:
		| ((value: string, eventDetails: AriaCombobox.ChangeEventDetails) => void)
		| undefined;
	/**
	 * The uncontrolled input value when initially rendered.
	 *
	 * To render a controlled input, use the `inputValue` prop instead.
	 */
	defaultInputValue?: InputValue;
	/**
	 * A ref to imperative actions.
	 * - `unmount`: Ends the closing phase of the combobox after an externally controlled closing animation finishes.
	 * Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the combobox completes closing on its own.
	 * Whether it leaves the DOM is decided by `keepMounted` on the portal.
	 * - `close`: Closes the combobox imperatively when called.
	 */
	actionsRef?: { current: AriaCombobox.Actions | null } | undefined;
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
		| ((itemValue: ItemValue | undefined, eventDetails: AriaCombobox.HighlightEventDetails) => void)
		| undefined;
	/**
	 * The hidden input element. Bindable.
	 */
	inputRef?: HTMLInputElement | null | undefined;
	/**
	 * Whether list items are presented in a grid layout.
	 * When enabled, arrow keys navigate across rows and columns inferred from DOM rows.
	 * @default false
	 */
	grid?: boolean | undefined;
	/**
	 * The items to be displayed in the list.
	 * Can be a flat array of items, an array of groups with items, or a collection created by
	 * the `createItems()` function, which derives each item's selection value and label.
	 * Nullish entries are not supported: remove them from the data before passing it.
	 */
	items?:
		| readonly any[]
		| readonly Group<any>[]
		| ComboboxItemCollection<Item, ItemValue>
		| undefined;
	/**
	 * Filtered items to display in the list.
	 * When provided, the list uses these items instead of filtering the `items` prop internally.
	 * When `items` is also provided, this array must preserve its flat or grouped structure.
	 * With a `createItems()` collection, pass source items rather than derived values.
	 * Nullish entries are not supported, as in `items`.
	 * Use when you want to control filtering logic externally with the `useFilter()` hook.
	 */
	filteredItems?: readonly Item[] | readonly Group<Item>[] | undefined;
	/**
	 * Filter function used to match items vs input query.
	 * Receives the source item, which is the derived value's item when `items` is a `createItems()`
	 * collection, and the item itself otherwise.
	 */
	filter?:
		| null
		| ((item: Item, query: string, itemToString?: (item: Item) => string) => boolean)
		| undefined;
	/**
	 * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for display in the input.
	 * If the shape of the object is `{ value, label }`, the label will be used automatically without needing to specify this prop.
	 * With a `createItems()` collection, this receives the derived value, and the collection's
	 * `getLabel` takes precedence for values it can resolve.
	 */
	itemToStringLabel?: ((itemValue: ItemValue) => string) | undefined;
	/**
	 * When the item values are objects (`<Combobox.Item value={object}>`), this function converts the object value to a string representation for form submission.
	 * If the shape of the object is `{ value, label }`, the value will be used automatically without needing to specify this prop.
	 * With a `createItems()` collection, this receives the derived value.
	 */
	itemToStringValue?: ((itemValue: ItemValue) => string) | undefined;
	/**
	 * Custom comparison logic used to determine if a combobox item value matches the current selected value. Useful when item values are objects without matching referentially.
	 * With a `createItems()` collection, both arguments are derived values.
	 * Defaults to `Object.is` comparison.
	 */
	isItemEqualToValue?: ((itemValue: ItemValue, value: ItemValue) => boolean) | undefined;
	/**
	 * Whether the items are being externally virtualized.
	 * @default false
	 */
	virtualized?: boolean | undefined;
	/**
	 * Whether the list is rendered inline without using the component's own popup.
	 *
	 * Specify `open` unconditionally in conjunction with this prop so the list is considered
	 * visible: `<Combobox.Root inline open>`
	 * @default false
	 */
	inline?: boolean | undefined;
	/**
	 * Determines if the popup enters a modal state when open.
	 * - `true`: user interaction is limited to the popup: document page scroll is locked and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 * @default false
	 */
	modal?: boolean | undefined;
	/**
	 * The maximum number of items to display in the list.
	 * @default -1
	 */
	limit?: number | undefined;
	/**
	 * Controls how the component behaves with respect to list filtering and inline autocompletion.
	 * - `list` (default): items are dynamically filtered based on the input value. The input value does not change based on the active item.
	 * - `both`: items are dynamically filtered based on the input value, which will temporarily change based on the active item (inline autocompletion).
	 * - `inline`: items are static (not filtered), and the input value will temporarily change based on the active item (inline autocompletion).
	 * - `none`: items are static (not filtered), and the input value will not change based on the active item.
	 * @default 'list'
	 */
	autoComplete?: 'list' | 'both' | 'inline' | 'none' | undefined;
	/**
	 * Provides a hint to the browser for autofill on the hidden input element.
	 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete
	 */
	formAutoComplete?: string | undefined;
	/**
	 * The locale to use for string comparison.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * Whether clicking an item should submit the owning form.
	 * @default false
	 */
	submitOnItemClick?: boolean | undefined;
	/**
	 * INTERNAL: When `selectionMode` is `none`, controls whether selecting an item fills the input.
	 */
	fillInputOnItemPress?: boolean | undefined;
}

export interface AriaComboboxState {}

export type AriaComboboxProps<
	Value,
	Mode extends SelectionMode = 'none',
	Item = Value,
> = ComboboxRootProps<Value, Item> & {
	/**
	 * How the combobox should remember the selected value.
	 */
	selectionMode: Mode;
	/**
	 * The selected value of the combobox. Use when controlled.
	 */
	selectedValue?: ComboboxItemValueType<Value, Mode> | undefined;
	/**
	 * The uncontrolled selected value of the combobox when it's initially rendered.
	 */
	defaultSelectedValue?: ComboboxItemValueType<Value, Mode> | null | undefined;
	/**
	 * Callback fired when the selected value of the combobox changes.
	 */
	onSelectedValueChange?:
		| ((
				value: ComboboxItemValueType<Value, Mode>,
				eventDetails: AriaCombobox.ChangeEventDetails,
		  ) => void)
		| undefined;
	/** INTERNAL: the query the list filters by, when it differs from the input value. */
	filterQuery?: string | undefined;
	/**
	 * Svelte: called with each selected value the combobox commits, so a root with a bindable
	 * value can write it back to its binding.
	 */
	onSelectedValueCommit?: ((value: any) => void) | undefined;
	/**
	 * Svelte: called with each input value the combobox commits, so a root with a bindable input
	 * value can write it back to its binding.
	 */
	onInputValueCommit?: ((value: string) => void) | undefined;
};

export namespace AriaCombobox {
	export type Props<Value, Mode extends SelectionMode = 'none', Item = Value> = AriaComboboxProps<
		Value,
		Mode,
		Item
	>;
	export type State = AriaComboboxState;

	export interface Actions {
		unmount: () => void;
		close: () => void;
	}

	export type HighlightEventReason =
		| typeof REASONS.keyboard
		| typeof REASONS.pointer
		| typeof REASONS.none;
	export type HighlightEventDetails = BaseUIHighlightEventDetails<
		HighlightEventReason,
		{ index: number }
	>;

	export type ChangeEventReason =
		| typeof REASONS.triggerPress
		| typeof REASONS.inputPress
		| typeof REASONS.outsidePress
		| typeof REASONS.itemPress
		| typeof REASONS.closePress
		| typeof REASONS.escapeKey
		| typeof REASONS.listNavigation
		| typeof REASONS.focusOut
		| typeof REASONS.inputChange
		| typeof REASONS.inputClear
		| typeof REASONS.clearPress
		| typeof REASONS.chipRemovePress
		| typeof REASONS.cancelOpen
		| typeof REASONS.imperativeAction
		| typeof REASONS.none;
	export type OpenChangeEventDetails = ChangeEventDetails & {
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	};
	export type ChangeEventDetails = BaseUIChangeEventDetails<ChangeEventReason> & {
		/**
		 * When `reason` is `input-clear` in multiple mode, indicates whether an item press caused the
		 * clear. Automatic cleanup clears omit this property.
		 */
		isItemPress?: boolean | undefined;
	};
}
