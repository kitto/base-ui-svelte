// Svelte port of packages/react/src/filter-dropdown/root/FilterDropdownRootContext.ts and
// packages/react/src/filter-dropdown/group/FilterDropdownGroupContext.ts @ v1.9.0
// Contexts hold getter-backed objects, so reads stay reactive.
import { getContext, hasContext, setContext } from 'svelte';
import type { BaseUIChangeEventDetails } from '../internals/createBaseUIEventDetails.js';
import type { REASONS } from '../internals/reasons.js';
import type { FilterDropdownStore } from './store.js';

export interface FilterDropdownItemRegistration {
	getText: () => string | undefined;
}

export type FilterDropdownFilter = (text: string, query: string) => boolean;

export interface FilterDropdownRootContext {
	readonly open: boolean;
	readonly disabled: boolean;
	readonly inputFocusVisible: boolean;
	setInputFocusVisible: (visible: boolean) => void;
	readonly keyboardModality: boolean;
	setKeyboardModality: (keyboardModality: boolean) => void;
	readonly autoHighlight: boolean | 'always';
	readonly triggerId: string | undefined;
	readonly defaultListId: string | undefined;
	readonly listId: string | undefined;
	/** Records the id the list rendered with, when it differs from `defaultListId`. */
	setRenderedListId: (id: string | undefined) => void;
	/** The input, which owns real focus while the host uses virtual list navigation. */
	focusOwnerRef: { current: HTMLElement | null };
	/** Moves the host's highlight. */
	setActiveIndex: (index: number | null) => void;
	/** Called with the previous items when the host's list changes after it first registered. */
	onItemsChange: (previousItems: readonly (HTMLElement | null)[]) => void;
	/** Reports a query edit and resets the highlight it invalidates. */
	onValueChange: (value: string, eventDetails: FilterDropdownRootChangeEventDetails) => void;
}

export interface FilterDropdownItemContext {
	/** The enclosing dropdown when this root is nested. */
	parent: FilterDropdownItemContext | null;
	store: FilterDropdownStore;
	registerItem: (id: symbol, registration: FilterDropdownItemRegistration) => () => void;
	listRef: { current: Array<HTMLElement | null> };
}

function throwMissingFilterRoot(): never {
	throw new Error(
		'Base UI: Filter parts are missing their filter context and cannot access the query or items. ' +
			'Wrap the component root in its filter provider.',
	);
}

const ItemContextKey = Symbol('FilterDropdownItemContext');
const RootContextKey = Symbol('FilterDropdownRootContext');
const ValueContextKey = Symbol('FilterDropdownValueContext');
const GroupContextKey = Symbol('FilterDropdownGroupContext');

export function setFilterDropdownItemContext(value: FilterDropdownItemContext | null) {
	setContext(ItemContextKey, value);
}

export function useFilterDropdownItemContext(optional?: false): FilterDropdownItemContext;
export function useFilterDropdownItemContext(optional: true): FilterDropdownItemContext | null;
export function useFilterDropdownItemContext(optional: boolean): FilterDropdownItemContext | null;
export function useFilterDropdownItemContext(optional = false) {
	const context = hasContext(ItemContextKey)
		? getContext<FilterDropdownItemContext | null>(ItemContextKey)
		: null;
	if (context === null && !optional) {
		throwMissingFilterRoot();
	}
	return context;
}

export function setFilterDropdownRootContext(value: FilterDropdownRootContext | null) {
	setContext(RootContextKey, value);
}

export function useFilterDropdownRootContext(optional?: false): FilterDropdownRootContext;
export function useFilterDropdownRootContext(optional: true): FilterDropdownRootContext | null;
export function useFilterDropdownRootContext(optional: boolean): FilterDropdownRootContext | null;
export function useFilterDropdownRootContext(optional = false) {
	const context = hasContext(RootContextKey)
		? getContext<FilterDropdownRootContext | null>(RootContextKey)
		: null;
	if (context === null && !optional) {
		throwMissingFilterRoot();
	}
	return context;
}

/**
 * Finds the dropdown that owns the given item list, walking out through nested roots.
 */
export function useFilterContextForList(listRef: { current: Array<HTMLElement | null> } | null) {
	let context = useFilterDropdownItemContext(true);
	if (listRef === null) {
		return null;
	}

	while (context !== null && context.listRef !== listRef) {
		context = context.parent;
	}
	return context;
}

/** The query, kept out of the store like Base UI's value context. */
export interface FilterDropdownValueContext {
	readonly current: string;
}

const EMPTY_VALUE: FilterDropdownValueContext = { current: '' };

export function setFilterDropdownValueContext(value: FilterDropdownValueContext) {
	setContext(ValueContextKey, value);
}

export function useFilterDropdownValueContext(): FilterDropdownValueContext {
	return hasContext(ValueContextKey)
		? getContext<FilterDropdownValueContext>(ValueContextKey)
		: EMPTY_VALUE;
}

export interface FilterDropdownGroupContext {
	registerItem: (id: symbol, retained: boolean) => () => void;
}

export function setFilterDropdownGroupContext(value: FilterDropdownGroupContext | null) {
	setContext(GroupContextKey, value);
}

export function useFilterDropdownGroupContext(): FilterDropdownGroupContext | null {
	return hasContext(GroupContextKey)
		? getContext<FilterDropdownGroupContext | null>(GroupContextKey)
		: null;
}

export type FilterDropdownRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.clearPress
	| typeof REASONS.popupClose;

export type FilterDropdownRootChangeEventDetails =
	BaseUIChangeEventDetails<FilterDropdownRootChangeEventReason>;
