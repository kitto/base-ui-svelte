// Svelte port of packages/react/src/menu/filter-root/MenuFilterContext.ts @ v1.9.0
// PORT: Base UI injects the filter parts through context so a plain menu never bundles them.
// Svelte parts import the filter parts directly and only ask whether the menu is filterable.
import { getContext, hasContext, setContext, untrack } from 'svelte';
import { useMenuRootContext } from '../root/MenuRootContext.svelte.js';
import { useFilterDropdownItem } from '../../filter-dropdown/useFilterDropdownItem.svelte.js';
import { useMenuFilterSubmenuTrigger } from './useMenuFilterSubmenuTrigger.svelte.js';

export interface MenuFilterItemParams {
	label?: string | undefined;
}

export interface MenuFilterItemResult {
	/** Whether the item matches the query. A hidden item renders nothing. */
	readonly visible: boolean;
	/** Registers the element with the filter. */
	ref: { current: HTMLElement | null } | null;
	/** Props the filter needs on the element, merged under the consumer's. */
	readonly props?: Record<string, unknown> | undefined;
}

export interface MenuFilterParentHandoff {
	/** The filterable parent's input, which the closing submenu returns focus to. */
	parentVirtualFocusRef: { current: HTMLElement | null } | undefined;
	handleFocus: (() => void) | undefined;
}

/** Marks the parts below a filter root. */
export interface MenuFilterImpl {
	filterable: true;
}

export const MENU_FILTER_IMPL: MenuFilterImpl = { filterable: true };

const MenuFilterImplContextKey = Symbol('MenuFilterImplContext');

export function setMenuFilterImplContext(value: MenuFilterImpl | null) {
	setContext(MenuFilterImplContextKey, value);
}

export function useMenuFilterImplContext(): MenuFilterImpl | null {
	return hasContext(MenuFilterImplContextKey)
		? getContext<MenuFilterImpl | null>(MenuFilterImplContextKey)
		: null;
}

export type MenuFilterPartScope =
	/** The part belongs to the nearest root. */
	| 'root'
	/** The part is an item of the parent list but renders inside its own submenu root. */
	| 'submenu-trigger';

/**
 * The filter implementation when the menu this part belongs to is filterable, otherwise `null`.
 * `virtualFocus` marks a filter root; a plain `Menu.Root` never sets it. The result is fixed for
 * a mounted part. Call during component init.
 */
export function useMenuFilterImpl(scope: MenuFilterPartScope = 'root'): MenuFilterImpl | null {
	const impl = useMenuFilterImplContext();
	const root = useMenuRootContext(true);

	if (impl === null || root === undefined) {
		return null;
	}

	const filterable = untrack(() =>
		scope === 'submenu-trigger' ? root.virtualFocus || root.parentVirtualFocus : root.virtualFocus,
	);
	return filterable ? impl : null;
}

/**
 * Throws unless the menu this part renders in is filterable, naming the part and the provider.
 */
export function useMenuFilterPart(part: string) {
	if (useMenuFilterImpl() === null) {
		throw new Error(
			`Base UI: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>. ` +
				'It reads the filter query and the matching items from the provider, which a plain menu ' +
				'does not have. Wrap the <Menu.Root> or <Menu.SubmenuRoot> it belongs to in ' +
				'<Menu.FilterProvider>. See https://base-ui.com/react/components/menu#filtering',
		);
	}
}

const UNFILTERED: MenuFilterItemResult = { visible: true, ref: null };

/**
 * Registers an item part with the filter of the menu it belongs to. A plain menu's items are
 * always visible. Call during component init.
 */
export function useMenuFilterItem(
	getParams: () => MenuFilterItemParams,
	scope: MenuFilterPartScope = 'root',
): MenuFilterItemResult {
	const impl = useMenuFilterImpl(scope);
	if (impl === null) {
		return UNFILTERED;
	}
	if (scope === 'submenu-trigger') {
		return useMenuFilterSubmenuTrigger(getParams);
	}
	const item = useFilterDropdownItem(() => ({ label: getParams().label }));
	return {
		get visible() {
			return item.visible;
		},
		ref: item.ref,
	};
}
