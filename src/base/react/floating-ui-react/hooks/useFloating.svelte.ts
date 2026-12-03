// Ported from mui/base-ui packages/react/src/floating-ui-react/hooks/useFloating.ts @ v1.9.0
// Svelte: options come through a getter. `useMemo` objects become `$derived`; the returned
// object is getter-backed so readers see the latest position. Call during component init.
import { untrack } from 'svelte';
import { isElement } from '@floating-ui/utils/dom';
import type { VirtualElement } from '../../../shims/floating-ui-react-dom.js';
import { useFloating as usePosition } from '../../../shims/floating-ui-react-dom.svelte.js';
import { useIsoLayoutEffect } from '../../../utils/useIsoLayoutEffect.svelte.js';
import type { FloatingRootStore } from '../components/FloatingRootStore.js';
import { useFloatingTreeGetter } from '../components/FloatingTree.svelte.js';
import type {
	ExtendedElements,
	ExtendedRefs,
	FloatingContext,
	NarrowedElement,
	ReferenceType,
	UseFloatingOptions,
	UseFloatingReturn,
} from '../types.js';

/**
 * Provides data to position a floating element and context to add interactions.
 * The caller supplies the root store, which owns the reference and floating elements.
 * @see https://floating-ui.com/docs/useFloating
 */
export function useBaseUIFloating(
	getOptions: () => UseFloatingOptions & { rootContext: FloatingRootStore },
): UseFloatingReturn {
	const options = $derived(getOptions());
	const nodeId = $derived(options.nodeId);
	// Svelte port: derived, so a caller whose root store changes (Navigation Menu follows the active
	// trigger's store) is followed as a React re-render with the new `rootContext` would be.
	const store = $derived(options.rootContext);

	const referenceElement = $derived(store.useState('referenceElement'));
	const floatingElement = $derived(store.useState('floatingElement'));
	const domReferenceElement = $derived(store.useState('domReferenceElement'));
	const open = $derived(store.useState('open'));
	const floatingId = $derived(store.useState('floatingId'));

	let positionReference = $state.raw<ReferenceType | null>(null);

	const domReferenceRef: { current: NarrowedElement<ReferenceType> | null } = { current: null };

	const getTree = useFloatingTreeGetter(() => options.externalTree);
	// State, not a derived: cleanups and late callbacks still read the last tree after unmount,
	// as React closures do.
	let tree = $state.raw(untrack(getTree));
	$effect.pre(() => {
		tree = getTree();
	});

	const position = usePosition(() => ({
		...options,
		elements: {
			reference: referenceElement,
			floating: floatingElement,
			domReference: domReferenceElement,
			...(positionReference && { reference: positionReference }),
		},
	}));

	function setPositionReference(node: ReferenceType | null) {
		const computedPositionReference = isElement(node)
			? ({
					getBoundingClientRect: () => node.getBoundingClientRect(),
					getClientRects: () => node.getClientRects(),
					contextElement: node,
				} satisfies VirtualElement)
			: node;
		// Store the positionReference in state if the DOM reference is specified externally via the
		// `elements.reference` option. This ensures that it won't be overridden on future renders.
		positionReference = computedPositionReference;
		position.refs.setReference(computedPositionReference);
	}

	const refs: ExtendedRefs = {
		...position.refs,
		setPositionReference,
		domReference: domReferenceRef,
	};

	const elements: ExtendedElements = $derived({
		...position.elements,
		domReference: domReferenceElement,
	});

	const context: FloatingContext = $derived({
		x: position.x,
		y: position.y,
		strategy: position.strategy,
		placement: position.placement,
		middlewareData: position.middlewareData,
		isPositioned: position.isPositioned,
		update: position.update,
		floatingStyles: position.floatingStyles,
		dataRef: store.context.dataRef,
		open,
		onOpenChange: store.setOpen,
		events: store.context.events,
		floatingId,
		refs,
		elements,
		nodeId,
		rootStore: store,
	});

	useIsoLayoutEffect(
		() => {
			if (domReferenceElement) {
				domReferenceRef.current = domReferenceElement as NarrowedElement<ReferenceType> | null;
			}
		},
		() => [domReferenceElement],
	);

	// Base UI runs this after every render; here it re-runs when the context does.
	useIsoLayoutEffect(
		() => {
			store.context.dataRef.current.floatingContext = context;

			const node = tree?.nodesRef.current.find((n) => n.id === nodeId);
			if (node) {
				node.context = context;
			}
		},
		() => [context, nodeId],
	);

	return {
		get x() {
			return position.x;
		},
		get y() {
			return position.y;
		},
		get strategy() {
			return position.strategy;
		},
		get placement() {
			return position.placement;
		},
		get middlewareData() {
			return position.middlewareData;
		},
		get isPositioned() {
			return position.isPositioned;
		},
		update: position.update,
		get floatingStyles() {
			return position.floatingStyles;
		},
		get context() {
			return context;
		},
		refs,
		get elements() {
			return elements;
		},
		get rootStore() {
			return store;
		},
	} as UseFloatingReturn;
}
