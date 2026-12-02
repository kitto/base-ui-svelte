// Svelte port of packages/react/src/internals/composite/list/useCompositeListItem.ts @ v1.9.0
import { useIsoLayoutEffect } from '../../../../utils/useIsoLayoutEffect.svelte.js';
import { useCompositeListContext } from './CompositeListContext.svelte.js';

export interface UseCompositeListItemParameters<Metadata> {
	/**
	 * Whether to guess the initial index from render order, avoiding a re-render after mount for
	 * flat lists.
	 * @default false
	 */
	guess?: boolean | undefined;
	index?: number | undefined;
	label?: string | null | undefined;
	/**
	 * Metadata published with the item. Keep object values referentially stable to avoid
	 * unnecessarily detaching and reattaching the ref.
	 */
	metadata?: Metadata | undefined;
	/** Keep the ref object stable to avoid unnecessarily reattaching the item. */
	textRef?: { current: HTMLElement | null } | undefined;
}

export interface UseCompositeListItemReturnValue {
	/**
	 * Attach through an element's refs. It reads the parameters, so an attachment that calls it
	 * re-runs when they change, as React reattaches a callback ref whose identity changed.
	 */
	ref: (node: HTMLElement | null) => (() => void) | undefined;
	readonly index: number;
}

/**
 * Used to register a list item and its index (DOM position) in the `CompositeList`.
 * Svelte port: parameters are a getter. Call during component init.
 */
export function useCompositeListItem<Metadata>(
	getParams: () => UseCompositeListItemParameters<Metadata> = () => ({}),
): UseCompositeListItemReturnValue {
	const { register, unregister, subscribeMapChange, nextIndexRef } = useCompositeListContext();

	// Guess the index from the render order. This avoids an update after mount for
	// flat lists rendered in DOM order; when the guess is wrong (grouped or out-of-order
	// rendering), the list's flush corrects it before paint.
	const initial = getParams();
	let initialIndex = -1;
	if (initial.index == null && initial.guess) {
		initialIndex = nextIndexRef.current;
		nextIndexRef.current += 1;
	}
	let internalIndex = $state(initialIndex);

	const componentRef: { current: Element | null } = { current: null };

	// Deliberately identity-sensitive: nested items sharing one DOM node rely on ref attachment
	// order to decide which registration wins, and republishing from an effect instead would let
	// an inner item's later update silently take ownership from the outer one.
	//
	// Svelte port: attaching returns a cleanup (React 19 ref cleanup semantics). Svelte attaches a
	// replacement element before it detaches the old one, so the cleanup unregisters only the node
	// it registered. Calling `ref(null)` still detaches whatever is attached.
	function ref(node: HTMLElement | null) {
		const previousNode = componentRef.current;

		if (previousNode) {
			unregister(previousNode);
		}

		componentRef.current = node;

		if (!node) {
			return undefined;
		}

		// Read only on attach: a detach can run after the owner is destroyed.
		const { metadata, label, textRef, index: externalIndex } = getParams();
		register(node, {
			metadata: metadata ?? null,
			index: externalIndex ?? null,
			label,
			textRef,
		});

		return () => {
			if (componentRef.current === node) {
				unregister(node);
				componentRef.current = null;
			}
		};
	}

	useIsoLayoutEffect(
		() => {
			if (getParams().index != null) {
				return undefined;
			}

			return subscribeMapChange((map) => {
				const i = componentRef.current
					? (map.get(componentRef.current) as { index: number } | undefined)?.index
					: null;

				if (i != null) {
					internalIndex = i;
				}
			});
		},
		() => [getParams().index],
	);

	return {
		ref,
		get index() {
			return getParams().index ?? internalIndex;
		},
	};
}
