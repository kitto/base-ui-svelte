// Ported from mui/base-ui packages/react/src/menu/item/useMenuItemCommonProps.ts @ v1.9.0
// Svelte: parameters come through a getter and the props are a `$derived`, read through the
// returned getter. Handler names are lowercase. Call during component init.
import { platform } from '../../../utils/platform/index.js';
import type { HTMLProps } from '../../internals/types.js';
import type { MenuStore } from '../store/MenuStore.js';
import { REASONS } from '../../internals/reasons.js';
import { useContextMenuRootContext } from '../../context-menu/root/ContextMenuRootContext.svelte.js';
import { useMenuRootContext } from '../root/MenuRootContext.svelte.js';
import { dispatchClickWithModifiers } from '../../utils/dispatchClickWithModifiers.js';
import type { UseMenuItemMetadata } from './useMenuItem.svelte.js';

function preventMouseDownDefault(event: MouseEvent) {
	event.preventDefault();
}

export interface UseMenuItemCommonPropsParameters {
	/**
	 * Whether to close the menu when the item is clicked.
	 */
	closeOnClick: boolean;
	/**
	 * Whether the item is highlighted.
	 */
	highlighted: boolean;
	/**
	 * The id of the menu item.
	 */
	id: string | undefined;
	/**
	 * The node id of the menu positioner.
	 */
	nodeId: string | undefined;
	/**
	 * The menu store.
	 */
	store: MenuStore<any>;
	/**
	 * A ref that is set to `true` when the user is using the typeahead feature.
	 */
	typingRef?: { current: boolean } | undefined;
	/**
	 * The ref to the item element.
	 */
	itemRef: { current: HTMLElement | null };
	/**
	 * Metadata of the menu item.
	 */
	itemMetadata: UseMenuItemMetadata;
}

export function useMenuItemCommonProps(
	getParams: () => UseMenuItemCommonPropsParameters,
): () => HTMLProps {
	const params = $derived(getParams());

	const rootContext = useMenuRootContext();
	const contextMenuContext = useContextMenuRootContext(true);

	// A submenu trigger is an item of the parent menu's list, so it follows that list's focus model.
	const isSubmenuTrigger = $derived(params.itemMetadata.type === 'submenu-trigger');
	const virtualFocus = $derived(
		isSubmenuTrigger ? rootContext.parentVirtualFocus : rootContext.virtualFocus,
	);
	const selectionStore = $derived(
		isSubmenuTrigger && rootContext.parent.type === 'menu'
			? rootContext.parent.store
			: rootContext.store,
	);
	const ariaSelected = $derived(selectionStore.useState('webkitAriaSelected', params.highlighted));

	const menuEvents = $derived(params.store.useState('floatingTreeRoot').events);
	const open = $derived(params.store.useState('open'));

	const isContextMenu = contextMenuContext !== undefined;
	// `-1` rather than omitting it, which leaves links and buttons in the tab order.
	const tabIndex = $derived(!virtualFocus && open && params.highlighted ? 0 : -1);

	const props = $derived.by((): HTMLProps => {
		const { closeOnClick, id, nodeId, store, typingRef, itemRef, itemMetadata } = params;
		const events = menuEvents;
		return {
			id,
			role: 'menuitem' as const,
			tabindex: tabIndex,
			'aria-selected': ariaSelected,
			// Real focus stays on the input or list that owns virtual navigation.
			onmousedown: virtualFocus ? preventMouseDownDefault : undefined,
			onkeydown(event: KeyboardEvent) {
				if (event.key === ' ' && typingRef?.current) {
					event.preventDefault();
				}
			},
			onmousemove(event: MouseEvent) {
				if (!nodeId) {
					return;
				}

				// Inform the floating tree that a menu item within this menu was hovered/moved over
				// so unrelated descendant submenus can be closed.
				events.emit('itemhover', {
					nodeId,
					target: event.currentTarget,
				});
			},
			onclick(event: MouseEvent) {
				if (closeOnClick) {
					events.emit('close', { domEvent: event, reason: REASONS.itemPress });
				}
			},
			onmouseup(event: MouseEvent) {
				if (contextMenuContext) {
					const initialCursorPoint = contextMenuContext.initialCursorPointRef.current;
					contextMenuContext.initialCursorPointRef.current = null;
					if (
						isContextMenu &&
						initialCursorPoint &&
						Math.abs(event.clientX - initialCursorPoint.x) <= 1 &&
						Math.abs(event.clientY - initialCursorPoint.y) <= 1
					) {
						return;
					}

					// On non-macOS platforms, this mouseup belongs to the right-click gesture
					// that opened the context menu, so it must not activate an item.
					if (isContextMenu && !platform.os.mac && event.button === 2) {
						return;
					}
				}

				if (
					itemRef.current &&
					store.context.allowMouseUpTriggerRef.current &&
					(!isContextMenu || event.button === 2)
				) {
					// This fires whenever the user clicks on the trigger, moves the cursor, and releases it over the item.
					// We trigger the click and override the `closeOnClick` preference to always close the menu.
					if (itemMetadata.type === 'regular-item') {
						// `detail: 1` and `pointerType: 'mouse'` mark this as a mouse-gesture click so
						// MenuRoot and FloatingFocusManager don't treat it as a keyboard activation.
						dispatchClickWithModifiers(itemRef.current, event, {
							detail: 1,
							pointerType: 'mouse',
						});
					}
				}
			},
		};
	});

	return () => props;
}

export interface UseMenuItemCommonPropsState {}
