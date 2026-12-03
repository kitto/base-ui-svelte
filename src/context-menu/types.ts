// Public types for ContextMenu, following Base UI 1.9's `ContextMenu.*.Props` and `ContextMenu.*.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type {
	MenuRootActions,
	MenuRootChangeEventReason,
	MenuRootProps,
	MenuPositionerProps,
	MenuPositionerState,
} from '../menu/types.js';

export type {
	MenuBackdropProps as ContextMenuBackdropProps,
	MenuBackdropState as ContextMenuBackdropState,
	MenuPortalProps as ContextMenuPortalProps,
	MenuPortalState as ContextMenuPortalState,
	MenuPopupProps as ContextMenuPopupProps,
	MenuPopupState as ContextMenuPopupState,
	MenuArrowProps as ContextMenuArrowProps,
	MenuArrowState as ContextMenuArrowState,
	MenuViewportProps as ContextMenuViewportProps,
	MenuViewportState as ContextMenuViewportState,
	MenuGroupProps as ContextMenuGroupProps,
	MenuGroupState as ContextMenuGroupState,
	MenuGroupLabelProps as ContextMenuGroupLabelProps,
	MenuGroupLabelState as ContextMenuGroupLabelState,
	MenuItemProps as ContextMenuItemProps,
	MenuItemState as ContextMenuItemState,
	MenuLinkItemProps as ContextMenuLinkItemProps,
	MenuLinkItemState as ContextMenuLinkItemState,
	MenuCheckboxItemProps as ContextMenuCheckboxItemProps,
	MenuCheckboxItemState as ContextMenuCheckboxItemState,
	MenuCheckboxItemChangeEventReason as ContextMenuCheckboxItemChangeEventReason,
	MenuCheckboxItemChangeEventDetails as ContextMenuCheckboxItemChangeEventDetails,
	MenuCheckboxItemIndicatorProps as ContextMenuCheckboxItemIndicatorProps,
	MenuCheckboxItemIndicatorState as ContextMenuCheckboxItemIndicatorState,
	MenuRadioGroupProps as ContextMenuRadioGroupProps,
	MenuRadioGroupState as ContextMenuRadioGroupState,
	MenuRadioGroupChangeEventReason as ContextMenuRadioGroupChangeEventReason,
	MenuRadioGroupChangeEventDetails as ContextMenuRadioGroupChangeEventDetails,
	MenuRadioItemProps as ContextMenuRadioItemProps,
	MenuRadioItemState as ContextMenuRadioItemState,
	MenuRadioItemIndicatorProps as ContextMenuRadioItemIndicatorProps,
	MenuRadioItemIndicatorState as ContextMenuRadioItemIndicatorState,
	MenuSubmenuRootProps as ContextMenuSubmenuRootProps,
	MenuSubmenuRootState as ContextMenuSubmenuRootState,
	MenuSubmenuRootChangeEventReason as ContextMenuSubmenuRootChangeEventReason,
	MenuSubmenuRootChangeEventDetails as ContextMenuSubmenuRootChangeEventDetails,
	MenuSubmenuTriggerProps as ContextMenuSubmenuTriggerProps,
	MenuSubmenuTriggerState as ContextMenuSubmenuTriggerState,
} from '../menu/types.js';
export type {
	SeparatorProps as ContextMenuSeparatorProps,
	SeparatorState as ContextMenuSeparatorState,
} from '../separator/index.js';

// oxlint-disable-next-line typescript/no-empty-object-type
export interface ContextMenuRootState {}

export interface ContextMenuRootProps extends Omit<
	MenuRootProps,
	// Context Menu has no detached-trigger support (it opens from a right-click/long-press
	// area, not a registered trigger), so these inherited props are not applicable.
	| 'handle'
	| 'triggerId'
	| 'defaultTriggerId'
	| 'modal'
	| 'openOnHover'
	| 'delay'
	| 'closeDelay'
	| 'closeParentOnEsc'
	| 'onOpenChange'
	// Context Menu opens from a pointer position rather than a registered trigger, so the
	// snippet form of `children` (which receives the active trigger's payload) is not applicable.
	| 'children'
> {
	/**
	 * Event handler called when the menu is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: ContextMenuRootChangeEventDetails) => void)
		| undefined;
	/**
	 * @ignore
	 * @deprecated This prop has no effect on Context Menu.
	 */
	closeParentOnEsc?: MenuRootProps['closeParentOnEsc'] | undefined;
	children?: Snippet | undefined;
}

export type ContextMenuRootActions = MenuRootActions;
export type ContextMenuRootChangeEventReason = MenuRootChangeEventReason;
export type ContextMenuRootChangeEventDetails =
	BaseUIChangeEventDetails<ContextMenuRootChangeEventReason>;

export interface ContextMenuTriggerState {
	/**
	 * Whether the context menu is currently open.
	 */
	open: boolean;
}

export interface ContextMenuTriggerProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<ContextMenuTriggerState, HTMLDivElement> {
	children?: Snippet | undefined;
}

export interface ContextMenuPositionerState extends MenuPositionerState {}

export interface ContextMenuPositionerProps extends Omit<
	MenuPositionerProps,
	'positionMethod' | 'side' | 'sideOffset' | 'align' | 'alignOffset' | 'arrowPadding'
> {
	/**
	 * @ignore
	 * @deprecated This prop has no effect on Context Menu.
	 */
	positionMethod?: MenuPositionerProps['positionMethod'] | undefined;
	/**
	 * Which side of the anchor element to align the popup against.
	 * May automatically change to avoid collisions.
	 *
	 * Submenus default to `'inline-end'`.
	 * @default 'bottom'
	 */
	side?: MenuPositionerProps['side'] | undefined;
	/**
	 * Distance between the anchor and the popup in pixels.
	 * Also accepts a function that returns the distance to read the dimensions of the anchor
	 * and positioner elements, along with its side and alignment.
	 *
	 * Defaults to `-5` for root context menus when `side` is not specified and `align` is not
	 * `'center'`. Otherwise, it defaults to `0`.
	 */
	sideOffset?: MenuPositionerProps['sideOffset'] | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'start'
	 */
	align?: MenuPositionerProps['align'] | undefined;
	/**
	 * Additional offset along the alignment axis in pixels.
	 * Also accepts a function that returns the offset to read the dimensions of the anchor
	 * and positioner elements, along with its side and alignment.
	 *
	 * Defaults to `2` for root context menus when `side` is not specified and `align` is not
	 * `'center'`. Otherwise, it defaults to `0`.
	 */
	alignOffset?: MenuPositionerProps['alignOffset'] | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup.
	 *
	 * Root context menus always use `0`. Submenus default to `5`.
	 */
	arrowPadding?: MenuPositionerProps['arrowPadding'] | undefined;
}
