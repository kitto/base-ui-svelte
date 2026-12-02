// Svelte port of packages/react/src/menu/filter-provider/MenuFilterProviderContext.ts and
// MenuFilterProviderOptions.ts @ v1.9.0
// PORT: Base UI hands the filterable root components through this context so a plain menu never
// bundles them. Svelte roots import them directly; the context carries only the options.
import { getContext, hasContext, setContext } from 'svelte';
import type {
	FilterDropdownFilter,
	FilterDropdownRootChangeEventDetails,
} from '../../filter-dropdown/FilterDropdownRootContext.svelte.js';

/** The filtering props of `Menu.FilterProvider`, applied to the root directly inside it. */
export interface MenuFilterProviderOptions {
	/**
	 * Filter function used to match items against the query. Receives each item's `label` (or its
	 * rendered text) and the trimmed query, and keeps the item when it returns `true`.
	 * By default, items match when they contain the query, ignoring case, accents, and punctuation.
	 * Pass `null` when rendering filtered items yourself.
	 */
	filter?: FilterDropdownFilter | null | undefined;
	/**
	 * Whether filtering highlights the first matching item automatically.
	 * - `true`: highlight it while the query is not empty.
	 * - `'always'`: highlight it even when the query is empty.
	 *
	 * Opening the menu from the keyboard highlights the first item either way, and the arrow keys
	 * can move the highlight to another item. With either value, the arrow keys wrap within the
	 * list rather than returning to the input, and with `'always'` a pointer highlight stays when
	 * the pointer leaves.
	 * @default false
	 */
	autoHighlight?: boolean | 'always' | undefined;
	/**
	 * The locale the default `filter` uses for string comparison.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The uncontrolled filter query when the menu is initially rendered.
	 * To render a controlled query, use the `value` prop instead.
	 */
	defaultValue?: string | undefined;
	/**
	 * The filter query. Use when controlled. Bindable.
	 * When the popup closes, `onValueChange` is called with an empty query.
	 */
	value?: string | undefined;
	/**
	 * Event handler called when the filter query changes.
	 */
	onValueChange?:
		| ((value: string, eventDetails: FilterDropdownRootChangeEventDetails) => void)
		| undefined;
}

/** Internal: writes an accepted query back to the provider's bound `value`. */
export interface MenuFilterProviderInternalOptions extends MenuFilterProviderOptions {
	onValueCommit?: ((value: string) => void) | undefined;
}

/**
 * What `Menu.FilterProvider` hands to the root directly inside it. Non-null only directly below a
 * provider: the root that consumes it resets it, so a plain `Menu.SubmenuRoot` inside a filterable
 * menu stays plain.
 */
export interface MenuFilterProviderContext {
	readonly options: MenuFilterProviderInternalOptions;
}

const MenuFilterProviderContextKey = Symbol('MenuFilterProviderContext');

export function setMenuFilterProviderContext(value: MenuFilterProviderContext | null) {
	setContext(MenuFilterProviderContextKey, value);
}

export function useMenuFilterProviderContext(): MenuFilterProviderContext | null {
	return hasContext(MenuFilterProviderContextKey)
		? getContext<MenuFilterProviderContext | null>(MenuFilterProviderContextKey)
		: null;
}
