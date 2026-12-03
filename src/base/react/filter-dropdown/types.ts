// Svelte port of the prop and state types in packages/react/src/filter-dropdown @ v1.9.0
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from 'svelte/elements';
import type { BaseUIComponentProps } from '../../../internal/render.js';

export interface FilterDropdownInputState {
	/**
	 * Whether the input shows its focus ring.
	 * Cleared when keyboard navigation highlights an item.
	 */
	highlighted: boolean;
}

export interface FilterDropdownInputProps
	extends
		Omit<HTMLInputAttributes, 'class' | 'style' | 'children' | 'value' | 'id'>,
		BaseUIComponentProps<FilterDropdownInputState, HTMLInputElement> {
	id?: string | undefined;
}

export interface FilterDropdownInputHostProps extends FilterDropdownInputProps {
	/** The id of the item the host highlights, which the input points at while it holds focus. */
	activeItemId?: string | undefined;
	/** The host's list navigation props, without a key handler. */
	navigationProps?: Record<string, unknown> | undefined;
}

// oxlint-disable-next-line typescript/no-empty-object-type
export interface FilterDropdownListState {}

export interface FilterDropdownListProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children' | 'id'>,
		BaseUIComponentProps<FilterDropdownListState, HTMLDivElement> {
	id?: string | undefined;
	children?: Snippet | undefined;
}

export interface FilterDropdownClearState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

export interface FilterDropdownClearProps
	extends
		Omit<HTMLButtonAttributes, 'class' | 'style' | 'children' | 'disabled'>,
		BaseUIComponentProps<FilterDropdownClearState, HTMLButtonElement> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 * Set to `false` if the rendered element is not a button (for example, `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	children?: Snippet | undefined;
}

// oxlint-disable-next-line typescript/no-empty-object-type
export interface FilterDropdownEmptyState {}

export interface FilterDropdownEmptyProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'children'>,
		BaseUIComponentProps<FilterDropdownEmptyState, HTMLDivElement> {
	children?: Snippet | undefined;
}
