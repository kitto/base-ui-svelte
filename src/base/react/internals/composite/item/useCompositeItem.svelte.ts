// Svelte port of packages/react/src/internals/composite/item/useCompositeItem.ts @ v1.9.0
import type { HTMLProps } from '../../types.js';
import { useCompositeRootContext } from '../root/CompositeRootContext.svelte.js';
import { useCompositeListItem } from '../list/useCompositeListItem.svelte.js';
import type { UseCompositeListItemParameters } from '../list/useCompositeListItem.svelte.js';

export interface UseCompositeItemParameters<Metadata> extends Pick<
	UseCompositeListItemParameters<Metadata>,
	'metadata'
> {}

/** Svelte port: parameters are a getter, and the return value's fields are reactive getters. */
export function useCompositeItem<Metadata>(
	getParams: () => UseCompositeItemParameters<Metadata> = () => ({}),
) {
	const context = useCompositeRootContext();
	const listItem = useCompositeListItem(getParams);

	const isHighlighted = $derived(context.highlightedIndex === listItem.index);

	const itemRef: { current: HTMLElement | null } = { current: null };

	// Svelte port of `useMergedRefs(ref, itemRef)`; the cleanup keeps detach order-safe.
	function compositeRef(node: HTMLElement | null) {
		const cleanup = listItem.ref(node);
		itemRef.current = node;
		if (!node) {
			return undefined;
		}
		return () => {
			cleanup?.();
			if (itemRef.current === node) {
				itemRef.current = null;
			}
		};
	}

	const compositeProps: HTMLProps = $derived({
		tabindex: isHighlighted ? 0 : -1,
		onfocus() {
			context.onHighlightedIndexChange(listItem.index);
		},
		onmousemove() {
			const item = itemRef.current;
			if (!context.highlightItemOnHover || !item) {
				return;
			}

			const disabled = item.hasAttribute('disabled') || item.ariaDisabled === 'true';
			if (!isHighlighted && !disabled) {
				item.focus();
			}
		},
	});

	return {
		get compositeProps() {
			return compositeProps;
		},
		compositeRef,
		get index() {
			return listItem.index;
		},
	};
}
