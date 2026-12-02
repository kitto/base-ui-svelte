// Public types for Menu, following Base UI 1.9's `Menu.*.Props` and `Menu.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { InteractionType } from '../base/utils/useEnhancedClickHandler.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';
import type {
	Align,
	Side,
	UseAnchorPositioningSharedParameters,
} from '../base/react/internals/useAnchorPositioning.svelte.js';
import type { MenuHandle } from '../base/react/menu/store/MenuHandle.js';
import type { MenuFilterProviderOptions } from '../base/react/menu/filter-provider/MenuFilterProviderContext.svelte.js';
import type {
	FilterDropdownRootChangeEventDetails,
	FilterDropdownRootChangeEventReason,
} from '../base/react/filter-dropdown/FilterDropdownRootContext.svelte.js';
import type {
	FilterDropdownClearProps,
	FilterDropdownClearState,
	FilterDropdownEmptyProps,
	FilterDropdownEmptyState,
	FilterDropdownInputProps,
	FilterDropdownInputState,
} from '../base/react/filter-dropdown/types.js';
import type {
	MenuRootProps as BaseMenuRootProps,
	MenuRootActions,
	MenuRootChangeEventDetails,
	MenuRootChangeEventReason,
	MenuRootHighlightEventDetails,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootState,
} from '../base/react/menu/root/MenuRoot.js';

export type {
	MenuFilterProviderOptions,
	MenuHandle,
	MenuRootActions,
	MenuRootChangeEventDetails,
	MenuRootChangeEventReason,
	MenuRootHighlightEventDetails,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootState,
};

type ElementAttributes<El extends HTMLElement> = Omit<
	HTMLAttributes<El>,
	'class' | 'style' | 'children'
>;

/** Item parts declare `id` as Base UI does, so the DOM attribute's `null` is left out. */
type ItemElementAttributes = Omit<ElementAttributes<HTMLDivElement>, 'id'>;

export interface NativeButtonProps {
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `false` if the rendered element is not a button (for example, `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

export interface NonNativeButtonProps {
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `true` if the rendered element is a native button.
	 * @default false
	 */
	nativeButton?: boolean | undefined;
}

export type MenuRootProps<Payload = unknown> = BaseMenuRootProps<Payload>;

export interface MenuTriggerState {
	/** Whether the menu is currently open. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

export interface MenuTriggerProps<Payload = unknown>
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<MenuTriggerState, HTMLElement> {
	children?: Snippet | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/** A handle to associate the trigger with a menu. */
	handle?: MenuHandle<Payload> | undefined;
	/** A payload to pass to the menu when it is opened. */
	payload?: Payload | undefined;
	/** ID of the trigger. */
	id?: string | undefined;
	/** How long to wait before the menu may be opened on hover, in milliseconds. Requires `openOnHover`. @default 100 */
	delay?: number | undefined;
	/** How long to wait before closing the menu that was opened on hover, in milliseconds. Requires `openOnHover`. @default 0 */
	closeDelay?: number | undefined;
	/** Whether the menu should also open when the trigger is hovered. */
	openOnHover?: boolean | undefined;
}

export interface MenuPortalState {}

export interface MenuPortalProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<MenuPortalState, HTMLDivElement> {
	/** Whether to keep the portal mounted in the DOM while the popup is hidden. @default false */
	keepMounted?: boolean | undefined;
	/** A parent element to render the portal element into. */
	container?:
		| HTMLElement
		| ShadowRoot
		| { current: HTMLElement | ShadowRoot | null }
		| null
		| undefined;
	children?: Snippet | undefined;
}

export interface MenuPositionerState {
	/** Whether the menu is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether the component is nested. */
	nested: boolean;
	/** The type of instant transition, if any. */
	instant: string | undefined;
}

export interface MenuPositionerProps
	extends
		Omit<UseAnchorPositioningSharedParameters, 'side' | 'align'>,
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<MenuPositionerState, HTMLDivElement> {
	/** How to align the popup relative to the specified side. @default 'center' */
	align?: UseAnchorPositioningSharedParameters['align'] | undefined;
	/** Which side of the anchor element to align the popup against. May automatically change to avoid collisions. @default 'bottom' */
	side?: UseAnchorPositioningSharedParameters['side'] | undefined;
	children?: Snippet | undefined;
}

export interface MenuPopupState {
	transitionStatus: TransitionStatus;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the menu is currently open. */
	open: boolean;
	/** Whether the component is nested. */
	nested: boolean;
	/** The type of instant transition, if any. */
	instant: 'dismiss' | 'click' | 'group' | 'trigger-change' | undefined;
}

export interface MenuPopupProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<MenuPopupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/** @ignore */
	id?: string | undefined;
	/**
	 * Determines the element to focus when the menu is closed.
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

export interface MenuViewportState {
	/** The activation direction of the transitioned content. */
	activationDirection: string | undefined;
	/** Whether the viewport is currently transitioning between contents. */
	transitioning: boolean;
	/** Present if animations should be instant. */
	instant: 'dismiss' | 'click' | 'group' | 'trigger-change' | undefined;
}

export interface MenuViewportProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<MenuViewportState, HTMLDivElement> {
	/** The content to render inside the transition container. */
	children?: Snippet | undefined;
}

export interface MenuArrowState {
	/** Whether the menu is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

export interface MenuArrowProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<MenuArrowState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface MenuBackdropState {
	/** Whether the menu is currently open. */
	open: boolean;
	transitionStatus: TransitionStatus;
}

export interface MenuBackdropProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<MenuBackdropState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface MenuItemState {
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
}

interface MenuItemSharedProps extends NonNativeButtonProps {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/** Overrides the text label to use when the item is matched during keyboard text navigation. */
	label?: string | undefined;
	/** @ignore */
	id?: string | undefined;
}

export interface MenuItemProps
	extends
		MenuItemSharedProps,
		ItemElementAttributes,
		BaseUIComponentProps<MenuItemState, HTMLDivElement> {
	/** Whether to close the menu when the item is clicked. @default true */
	closeOnClick?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface MenuLinkItemState {
	/** Whether the item is highlighted. */
	highlighted: boolean;
}

export interface MenuLinkItemProps
	extends
		Omit<HTMLAnchorAttributes, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<MenuLinkItemState, HTMLAnchorElement> {
	/** Overrides the text label to use when the item is matched during keyboard text navigation. */
	label?: string | undefined;
	/** @ignore */
	id?: string | undefined;
	/** Whether to close the menu when the item is clicked. @default false */
	closeOnClick?: boolean | undefined;
	children?: Snippet | undefined;
}

export type MenuCheckboxItemChangeEventReason = MenuRootChangeEventReason;
export type MenuCheckboxItemChangeEventDetails = MenuRootChangeEventDetails;

export interface MenuCheckboxItemState {
	/** Whether the checkbox item should ignore user interaction. */
	disabled: boolean;
	/** Whether the checkbox item is currently highlighted. */
	highlighted: boolean;
	/** Whether the checkbox item is currently ticked. */
	checked: boolean;
}

export interface MenuCheckboxItemProps
	extends
		MenuItemSharedProps,
		ItemElementAttributes,
		BaseUIComponentProps<MenuCheckboxItemState, HTMLDivElement> {
	/**
	 * Whether the checkbox item is currently ticked. Bindable. To render an uncontrolled checkbox
	 * item, use `defaultChecked`.
	 */
	checked?: boolean | undefined;
	/** Receives the item's state, as base-ui-svelte did. Base UI's children take no arguments. */
	children?: Snippet<[MenuCheckboxItemState]> | undefined;
	/** Whether the checkbox item is initially ticked. @default false */
	defaultChecked?: boolean | undefined;
	/** Event handler called when the checkbox item is ticked or unticked. */
	onCheckedChange?:
		| ((checked: boolean, eventDetails: MenuCheckboxItemChangeEventDetails) => void)
		| undefined;
	/** Whether to close the menu when the item is clicked. @default false */
	closeOnClick?: boolean | undefined;
}

export interface MenuCheckboxItemIndicatorState {
	/** Whether the checkbox item is currently ticked. */
	checked: boolean;
	/** Whether the checkbox item should ignore user interaction. */
	disabled: boolean;
	/** Whether the checkbox item is currently highlighted. */
	highlighted: boolean;
	transitionStatus: TransitionStatus;
}

export interface MenuCheckboxItemIndicatorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<MenuCheckboxItemIndicatorState, HTMLSpanElement> {
	/** Whether to keep the HTML element in the DOM when the checkbox item is not checked. @default false */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

export type MenuRadioGroupChangeEventReason = MenuRootChangeEventReason;
export type MenuRadioGroupChangeEventDetails = MenuRootChangeEventDetails;

export interface MenuRadioGroupState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

export interface MenuRadioGroupProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<MenuRadioGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
	/** The controlled value of the radio item that should be currently selected. Bindable. */
	value?: any;
	/** The uncontrolled value of the radio item that should be initially selected. */
	defaultValue?: any;
	/** Function called when the selected value changes. */
	onValueChange?:
		| ((value: any, eventDetails: MenuRadioGroupChangeEventDetails) => void)
		| undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

export interface MenuRadioItemState {
	/** Whether the radio item should ignore user interaction. */
	disabled: boolean;
	/** Whether the radio item is currently highlighted. */
	highlighted: boolean;
	/** Whether the radio item is currently selected. */
	checked: boolean;
}

export interface MenuRadioItemProps
	extends
		MenuItemSharedProps,
		ItemElementAttributes,
		BaseUIComponentProps<MenuRadioItemState, HTMLDivElement> {
	/** Value of the radio item. This is the value that will be set in the MenuRadioGroup when the item is selected. */
	value: any;
	/** Receives the item's state, as base-ui-svelte did. Base UI's children take no arguments. */
	children?: Snippet<[MenuRadioItemState]> | undefined;
	/** Whether to close the menu when the item is clicked. @default false */
	closeOnClick?: boolean | undefined;
}

export interface MenuRadioItemIndicatorState {
	/** Whether the radio item is currently selected. */
	checked: boolean;
	/** Whether the radio item should ignore user interaction. */
	disabled: boolean;
	/** Whether the radio item is currently highlighted. */
	highlighted: boolean;
	transitionStatus: TransitionStatus;
}

export interface MenuRadioItemIndicatorProps
	extends
		ElementAttributes<HTMLSpanElement>,
		BaseUIComponentProps<MenuRadioItemIndicatorState, HTMLSpanElement> {
	/** Whether to keep the HTML element in the DOM when the radio item is inactive. @default false */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface MenuGroupState {}

export interface MenuGroupProps
	extends ElementAttributes<HTMLDivElement>, BaseUIComponentProps<MenuGroupState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface MenuGroupLabelState {}

export interface MenuGroupLabelProps
	extends
		ElementAttributes<HTMLDivElement>,
		BaseUIComponentProps<MenuGroupLabelState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export type MenuSubmenuRootChangeEventReason = MenuRootChangeEventReason;
export type MenuSubmenuRootChangeEventDetails = MenuRootChangeEventDetails;

export interface MenuSubmenuRootState {}

export interface MenuSubmenuRootProps extends Omit<
	BaseMenuRootProps,
	| 'modal'
	| 'openOnHover'
	| 'onOpenChange'
	| 'handle'
	| 'triggerId'
	| 'defaultTriggerId'
	| 'children'
> {
	/** Event handler called when the menu is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: MenuSubmenuRootChangeEventDetails) => void)
		| undefined;
	/** When in a submenu, determines whether pressing the Escape key closes the entire menu, or only the current child menu. @default false */
	closeParentOnEsc?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface MenuSubmenuTriggerState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
	/** Whether the menu is currently open. */
	open: boolean;
}

export interface MenuSubmenuTriggerProps
	extends
		MenuItemSharedProps,
		ItemElementAttributes,
		BaseUIComponentProps<MenuSubmenuTriggerState, HTMLDivElement> {
	/** How long to wait before the menu may be opened on hover, in milliseconds. Requires `openOnHover`. @default 100 */
	delay?: number | undefined;
	/** How long to wait before closing the menu that was opened on hover, in milliseconds. Requires `openOnHover`. @default 0 */
	closeDelay?: number | undefined;
	/** Whether the menu should also open when the trigger is hovered. @default true */
	openOnHover?: boolean | undefined;
	children?: Snippet | undefined;
}

// Filtering, as Base UI 1.9's `Menu.FilterProvider`, `Menu.Input`, `Menu.List`, `Menu.Clear` and
// `Menu.Empty`.

// oxlint-disable-next-line typescript/no-empty-object-type
export interface MenuFilterProviderState {}

export type MenuFilterProviderChangeEventReason = FilterDropdownRootChangeEventReason;
export type MenuFilterProviderChangeEventDetails = FilterDropdownRootChangeEventDetails;

export interface MenuFilterProviderProps extends MenuFilterProviderOptions {
	/** The `<Menu.Root>` or `<Menu.SubmenuRoot>` to make filterable. */
	children?: Snippet | undefined;
}

export interface MenuInputState extends FilterDropdownInputState {}
export interface MenuInputProps extends FilterDropdownInputProps {}

// oxlint-disable-next-line typescript/no-empty-object-type
export interface MenuListState {}

export interface MenuListProps
	extends
		Omit<ElementAttributes<HTMLDivElement>, 'id'>,
		BaseUIComponentProps<MenuListState, HTMLDivElement> {
	id?: string | undefined;
	children?: Snippet | undefined;
}

export interface MenuClearState extends FilterDropdownClearState {}
export interface MenuClearProps extends FilterDropdownClearProps {}

export interface MenuEmptyState extends FilterDropdownEmptyState {}
export interface MenuEmptyProps extends FilterDropdownEmptyProps {}
