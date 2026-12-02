// Public types for Collapsible, following Base UI 1.9's `Collapsible.*.Props` and `.State`.
// Svelte differences are listed in .upstream/DIVERGENCES.md.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../internal/render.js';
import type { NativeButtonProps } from '../base/react/internals/types.js';
import type { BaseUIChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
import type { REASONS } from '../base/react/internals/reasons.js';
import type { TransitionStatus } from '../base/react/internals/useTransitionStatus.svelte.js';

export interface CollapsibleRootState {
	/**
	 * Whether the collapsible panel is currently open.
	 */
	open: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	transitionStatus: TransitionStatus;
}

export type CollapsibleRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type CollapsibleRootChangeEventDetails =
	BaseUIChangeEventDetails<CollapsibleRootChangeEventReason>;

export interface CollapsibleRootProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<CollapsibleRootState, HTMLDivElement> {
	/**
	 * Whether the collapsible panel is currently open.
	 *
	 * To render an uncontrolled collapsible, use the `defaultOpen` prop instead.
	 */
	open?: boolean | undefined;
	/**
	 * Whether the collapsible panel is initially open.
	 *
	 * To render a controlled collapsible, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/**
	 * Event handler called when the panel is opened or closed.
	 */
	onOpenChange?:
		| ((open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The collapsible's content. Receives the root state, as in base-ui-svelte.
	 */
	children?: Snippet<[CollapsibleRootState]> | undefined;
}

export interface CollapsibleTriggerState extends CollapsibleRootState {}

export interface CollapsibleTriggerProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		NativeButtonProps,
		BaseUIComponentProps<CollapsibleTriggerState, HTMLElement> {
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled?: boolean | undefined;
	children?: Snippet | undefined;
}

export interface CollapsiblePanelState extends CollapsibleRootState {
	transitionStatus: TransitionStatus;
}

export interface CollapsiblePanelProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<CollapsiblePanelState, HTMLDivElement> {
	/**
	 * Allows the browser's built-in page search to find and expand the panel contents.
	 *
	 * Overrides the `keepMounted` prop and uses `hidden="until-found"`
	 * to hide the element without removing it from the DOM.
	 *
	 * @default false
	 */
	hiddenUntilFound?: boolean | undefined;
	/**
	 * Whether to keep the element in the DOM while the panel is hidden.
	 * This prop is ignored when `hiddenUntilFound` is used.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	children?: Snippet | undefined;
}

/** Kept from base-ui-svelte. */
export type CollapsibleContext =
	import('../base/react/collapsible/root/CollapsibleRootContext.js').CollapsibleRootContext;
