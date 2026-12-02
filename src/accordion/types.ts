// Public types for Accordion, following Base UI 1.9's `Accordion.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { NativeButtonProps, Orientation } from '../base/react/internals/types.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

export type AccordionValue<Value = any> = Value[];

export interface AccordionRootState<Value = any> {
	/**
	 * The current value.
	 * Treat it as read-only: it may be a shared frozen array when no value is set.
	 */
	value: AccordionValue<Value>;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * The component orientation.
	 *
	 * Deprecated following the [APG guidance update](https://github.com/w3c/aria-practices/pull/3434)
	 * to remove roving focus.
	 *
	 * This state no longer affects keyboard focus behavior.
	 * @deprecated
	 */
	orientation: Orientation;
}

export type AccordionRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type AccordionRootChangeEventDetails =
	BaseUIChangeEventDetails<AccordionRootChangeEventReason>;

export interface AccordionRootProps<Value = any>
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children' | 'defaultValue'>,
		BaseUIComponentProps<AccordionRootState<Value>, HTMLDivElement> {
	/**
	 * The controlled value of the item(s) that should be expanded.
	 *
	 * To render an uncontrolled accordion, use the `defaultValue` prop instead.
	 */
	value?: AccordionValue<Value> | undefined;
	/**
	 * The uncontrolled value of the item(s) that should be initially expanded.
	 *
	 * To render a controlled accordion, use the `value` prop instead.
	 */
	defaultValue?: AccordionValue<Value> | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Allows the browser's built-in page search to find and expand the panel contents.
	 *
	 * Overrides the `keepMounted` prop and uses `hidden="until-found"`
	 * to hide the element without removing it from the DOM.
	 * @default false
	 */
	hiddenUntilFound?: boolean | undefined;
	/**
	 * Whether to keep the element in the DOM while the panel is closed.
	 * This prop is ignored when `hiddenUntilFound` is used.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/**
	 * Deprecated following the [APG guidance update](https://github.com/w3c/aria-practices/pull/3434)
	 * to remove roving focus.
	 *
	 * This prop no longer affects keyboard focus behavior.
	 * @deprecated
	 */
	loopFocus?: boolean | undefined;
	/**
	 * Event handler called when an accordion item is expanded or collapsed.
	 * Provides the new value as an argument.
	 */
	onValueChange?:
		| ((value: AccordionValue<Value>, eventDetails: AccordionRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether multiple items can be open at the same time.
	 * @default false
	 */
	multiple?: boolean | undefined;
	/**
	 * Deprecated following the [APG guidance update](https://github.com/w3c/aria-practices/pull/3434)
	 * to remove roving focus.
	 *
	 * This prop no longer affects keyboard focus behavior.
	 * @default 'vertical'
	 * @deprecated
	 */
	orientation?: Orientation | undefined;
	/**
	 * The accordion's content. Receives the root state.
	 */
	children?: Snippet<[AccordionRootState<Value>]> | undefined;
}

export interface AccordionItemState extends AccordionRootState {
	/**
	 * Whether the accordion item's panel is currently hidden.
	 */
	hidden: boolean;
	/**
	 * The item index.
	 */
	index: number;
	/**
	 * Whether the component is open.
	 */
	open: boolean;
}

export type AccordionItemChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type AccordionItemChangeEventDetails =
	BaseUIChangeEventDetails<AccordionItemChangeEventReason>;

export interface AccordionItemProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<AccordionItemState, HTMLDivElement> {
	/**
	 * A unique value that identifies this accordion item.
	 * If no value is provided, a unique ID will be generated automatically.
	 * Use when controlling the accordion programmatically, or to set an initial
	 * open state.
	 */
	value?: any;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Event handler called when the panel is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: AccordionItemChangeEventDetails) => void)
		| undefined;
	/**
	 * The item's content. Receives the item state.
	 */
	children?: Snippet<[AccordionItemState]> | undefined;
}

export interface AccordionHeaderState extends AccordionItemState {}

export interface AccordionHeaderProps
	extends
		Omit<HTMLAttributes<HTMLHeadingElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<AccordionHeaderState, HTMLHeadingElement> {
	children?: Snippet | undefined;
}

export interface AccordionTriggerState extends AccordionItemState {}

export interface AccordionTriggerProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children'>,
		NativeButtonProps,
		BaseUIComponentProps<AccordionTriggerState, HTMLElement> {
	children?: Snippet | undefined;
}

export interface AccordionPanelState extends AccordionItemState {
	/**
	 * The transition status of the component.
	 */
	transitionStatus: TransitionStatus;
}

export interface AccordionPanelProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<AccordionPanelState, HTMLDivElement>,
		Pick<AccordionRootProps, 'hiddenUntilFound' | 'keepMounted'> {
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte. */
export type AccordionOrientation = Orientation;
/** Kept from base-ui-svelte: the type of the root context. */
export type AccordionContext =
	import('../base/react/accordion/root/AccordionRootContext.js').AccordionRootContext;
/** Kept from base-ui-svelte: the type of the item context. */
export type AccordionItemContext =
	import('../base/react/accordion/item/AccordionItemContext.js').AccordionItemContext;
