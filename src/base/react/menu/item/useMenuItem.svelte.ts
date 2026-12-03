// Ported from mui/base-ui packages/react/src/menu/item/useMenuItem.ts @ v1.9.0
// Svelte: parameters come through a getter. `getItemProps` is rebuilt when its inputs change,
// so read it through the returned object. `itemRef` is one ref callback for the item and button
// refs (`useMergedRefs`). Call during component init.
import { useButton } from '../../internals/use-button/useButton.svelte.js';
import { mergeProps } from '../../../../internal/merge-props.js';
import type { HTMLProps } from '../../internals/types.js';
import type { MenuStore } from '../store/MenuStore.js';
import { setRef } from '../../../../internal/refs.js';
import { useMenuItemCommonProps } from './useMenuItemCommonProps.svelte.js';

export const REGULAR_ITEM = {
	type: 'regular-item' as const,
};

export function useMenuItem(getParams: () => UseMenuItemParameters): UseMenuItemReturnValue {
	const params = $derived(getParams());

	const itemRef: { current: HTMLElement | null } = { current: null };

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled: params.disabled,
		focusableWhenDisabled: true,
		native: params.nativeButton,
		composite: true,
	}));

	const commonProps = useMenuItemCommonProps(() => ({
		closeOnClick: params.closeOnClick,
		highlighted: params.highlighted,
		id: params.id,
		nodeId: params.nodeId,
		store: params.store,
		typingRef: params.typingRef ?? params.store.context.typingRef,
		itemRef,
		itemMetadata: params.itemMetadata,
	}));

	const getItemProps = $derived.by(() => {
		const common = commonProps();
		const itemMetadata = params.itemMetadata;
		return (externalProps?: HTMLProps): HTMLProps =>
			mergeProps(
				common,
				{
					onmouseenter(event: MouseEvent) {
						if (itemMetadata.type !== 'submenu-trigger') {
							return;
						}

						itemMetadata.setActive(event);
					},
				},
				externalProps,
				getButtonProps,
			);
	});

	function mergedRef(node: HTMLElement | null) {
		const cleanups = [setRef(itemRef, node), setRef(buttonRef, node as HTMLElement)];
		return () => {
			for (const cleanup of cleanups) {
				cleanup?.();
			}
		};
	}

	return {
		get getItemProps() {
			return getItemProps;
		},
		itemRef: mergedRef,
	};
}

export interface UseMenuItemParameters {
	/**
	 * Whether to close the menu when the item is clicked.
	 */
	closeOnClick: boolean;
	/**
	 * Whether the component should ignore user interaction.
	 */
	disabled: boolean;
	/**
	 * Determines if the menu item is highlighted.
	 */
	highlighted: boolean;
	/**
	 * The id of the menu item.
	 */
	id: string | undefined;
	/**
	 * Whether the component renders a native `<button>` element when replacing it
	 * via the `render` prop.
	 */
	nativeButton: boolean;
	/**
	 * Additional data specific to the item type.
	 */
	itemMetadata: UseMenuItemMetadata;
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
}

export type UseMenuItemMetadata =
	| typeof REGULAR_ITEM
	| {
			type: 'submenu-trigger';
			setActive: (event: MouseEvent) => void;
	  };

export interface UseMenuItemReturnValue {
	/**
	 * Resolver for the item component's props.
	 */
	getItemProps: (externalProps?: HTMLProps) => HTMLProps;
	/**
	 * The ref to the item element.
	 */
	itemRef: (node: HTMLElement | null) => () => void;
}

export interface UseMenuItemState {}
