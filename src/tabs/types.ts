// Public types for Tabs, following Base UI 1.9's `Tabs.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { NativeButtonProps, Orientation } from '../base/react/internals/types.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

export type TabsTabValue = any | null;

export type TabsTabActivationDirection = 'left' | 'right' | 'up' | 'down' | 'none';

export interface TabsTabPosition {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

export interface TabsTabSize {
	width: number;
	height: number;
}

export interface TabsTabMetadata {
	disabled: boolean;
	id: string | undefined;
	value: TabsTabValue | undefined;
}

export type TabsRootOrientation = Orientation;

export interface TabsRootState {
	/**
	 * The component orientation.
	 */
	orientation: TabsRootOrientation;
	/**
	 * The direction used for tab activation.
	 */
	tabActivationDirection: TabsTabActivationDirection;
}

export type TabsRootChangeEventReason =
	| typeof REASONS.none
	| typeof REASONS.disabled
	| typeof REASONS.missing
	| typeof REASONS.initial;
export type TabsRootChangeEventDetails = BaseUIChangeEventDetails<
	TabsRootChangeEventReason,
	{ activationDirection: TabsTabActivationDirection }
>;

export interface TabsRootProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children' | 'defaultValue'>,
		BaseUIComponentProps<TabsRootState, HTMLDivElement> {
	/**
	 * The value of the currently active `Tab`. Use when the component is controlled.
	 * When the value is `null`, no Tab will be active.
	 */
	value?: TabsTabValue | undefined;
	/**
	 * The default value. Use when the component is not controlled.
	 * When the value is `null`, no Tab will be active.
	 * @default 0
	 */
	defaultValue?: TabsTabValue | undefined;
	/**
	 * The component orientation (layout flow direction).
	 * @default 'horizontal'
	 */
	orientation?: TabsRootOrientation | undefined;
	/**
	 * Callback invoked when new value is being set.
	 *
	 * The event `reason` is `'none'` for user-initiated changes, such as a click
	 * or keyboard navigation; `'initial'` for the first automatic selection or
	 * fallback in uncontrolled roots when `defaultValue` is omitted or
	 * `undefined`, including when the implicit initial value is disabled or
	 * missing; `'disabled'` for automatic fallback when the selected tab becomes
	 * disabled in uncontrolled roots; or `'missing'` for automatic fallback when
	 * the selected tab is removed, or when an explicit `defaultValue` never
	 * matches a mounted tab in uncontrolled roots.
	 *
	 * For automatic changes, the selected value can be `null` when no enabled Tab
	 * is available as a fallback.
	 *
	 * Automatic changes cannot be canceled; calling `eventDetails.cancel()` for
	 * `'initial'`, `'disabled'`, or `'missing'` has no effect.
	 */
	onValueChange?:
		| ((value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => void)
		| undefined;
	/**
	 * The tabs' content. Receives the root state.
	 */
	children?: Snippet<[TabsRootState]> | undefined;
}

export interface TabsListState extends TabsRootState {}

export interface TabsListProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<TabsListState, HTMLDivElement> {
	/**
	 * Whether to automatically change the active tab on arrow key focus.
	 * Otherwise, tabs will be activated using <kbd>Enter</kbd> or <kbd>Space</kbd> key press.
	 * @default false
	 */
	activateOnFocus?: boolean | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item
	 * when the end of the list is reached while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface TabsTabState {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Whether the component is active.
	 */
	active: boolean;
	/**
	 * The component orientation.
	 */
	orientation: TabsRootOrientation;
	/**
	 * The direction used for tab activation.
	 */
	tabActivationDirection: TabsTabActivationDirection;
}

export interface TabsTabProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled' | 'value'>,
		NativeButtonProps,
		BaseUIComponentProps<TabsTabState, HTMLElement> {
	/**
	 * The value of the Tab.
	 */
	value: TabsTabValue;
	/**
	 * Whether the Tab is disabled.
	 *
	 * If a first Tab on a `<Tabs.List>` is disabled, it won't initially be selected.
	 * Instead, the next enabled Tab will be selected.
	 * However, it does not work like this during server-side rendering, as it is not known
	 * during pre-rendering which Tabs are disabled.
	 * To work around it, ensure that `defaultValue` or `value` on `<Tabs.Root>` is set to an enabled Tab's value.
	 */
	disabled?: boolean | undefined;
	/**
	 * The tab's content. Receives the tab state.
	 */
	children?: Snippet<[TabsTabState]> | undefined;
}

export interface TabsPanelMetadata {
	id?: string | undefined;
	value: TabsTabValue;
}

export interface TabsPanelState extends TabsRootState {
	/**
	 * Whether the component is hidden.
	 */
	hidden: boolean;
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface TabsPanelProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<TabsPanelState, HTMLDivElement> {
	/**
	 * The value of the TabPanel. It will be shown when the Tab with the corresponding value is active.
	 */
	value: TabsTabValue;
	/**
	 * Whether to keep the HTML element in the DOM while the panel is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface TabsIndicatorState extends TabsRootState {
	/**
	 * The active tab position.
	 */
	activeTabPosition: TabsTabPosition | null;
	/**
	 * The active tab size.
	 */
	activeTabSize: TabsTabSize | null;
	/**
	 * The component orientation.
	 */
	orientation: TabsRootOrientation;
}

export interface TabsIndicatorProps
	extends
		Omit<HTMLAttributes<HTMLSpanElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<TabsIndicatorState, HTMLSpanElement> {
	/**
	 * Whether to render itself before Svelte hydrates.
	 * This minimizes the time that the indicator isn't visible after server-side rendering.
	 * @default false
	 */
	renderBeforeHydration?: boolean | undefined;
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte. */
export type TabsOrientation = TabsRootOrientation;
/** Kept from base-ui-svelte: the type of the root context. */
export type TabsContext = import('../base/react/tabs/root/TabsRootContext.js').TabsRootContext;
