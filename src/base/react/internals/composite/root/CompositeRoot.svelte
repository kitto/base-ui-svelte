<!-- Ported from mui/base-ui packages/react/src/internals/composite/root/CompositeRoot.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type {
		ClassProp,
		RenderProp,
		StyleProp,
		StateAttributesMapping,
	} from '../../../../../internal/render.js';
	import type { RefLike } from '../../../../../internal/refs.js';
	import type { BaseUIEvent } from '../../types.js';
	import type { ModifierKey } from '../composite.js';
	import type { CompositeGridNavigator } from './gridNavigation.js';
	import type { CompositeMetadata } from '../list/CompositeList.svelte';

	export interface CompositeRootState {}

	export interface CompositeRootProps<Metadata, State extends Record<string, any>> {
		render?: RenderProp<State> | undefined;
		class?: ClassProp<State>;
		style?: StyleProp<State>;
		ref?: HTMLElement | null | undefined;
		children?: Snippet | undefined;
		props?:
			| Array<Record<string, any> | ((props: Record<string, any>) => Record<string, any>)>
			| undefined;
		state?: State | undefined;
		stateAttributesMapping?: StateAttributesMapping<State> | undefined;
		refs?: ReadonlyArray<RefLike | null | undefined> | undefined;
		tag?: string | undefined;
		orientation?: 'horizontal' | 'vertical' | 'both' | undefined;
		grid?: CompositeGridNavigator | undefined;
		loopFocus?: boolean | undefined;
		onLoop?:
			| ((
					event: KeyboardEvent,
					prevIndex: number,
					nextIndex: number,
					elementsRef: { current: Array<HTMLElement | null> },
			  ) => number)
			| undefined;
		highlightedIndex?: number | undefined;
		onHighlightedIndexChange?: ((index: number) => void) | undefined;
		enableHomeAndEndKeys?: boolean | undefined;
		onMapChange?: ((newMap: Map<Node, CompositeMetadata<Metadata>>) => void) | undefined;
		onkeydown?: ((event: BaseUIEvent<KeyboardEvent>) => void) | undefined;
		stopEventPropagation?: boolean | undefined;
		rootRef?: RefLike<Element> | undefined;
		disabledIndices?: number[] | undefined;
		modifierKeys?: ModifierKey[] | undefined;
		highlightItemOnHover?: boolean | undefined;
		[key: string]: unknown;
	}
</script>

<script lang="ts" generics="Metadata extends {}, State extends Record<string, any>">
	import { EMPTY_ARRAY, EMPTY_OBJECT } from '../../../../utils/empty.js';
	import { mergePropsN } from '../../../../../internal/merge-props.js';
	import RenderElement from '../../../../../internal/render-element.svelte';
	import CompositeList from '../list/CompositeList.svelte';
	import { useCompositeRoot } from './useCompositeRoot.svelte.js';
	import { setCompositeRootContext } from './CompositeRootContext.svelte.js';
	import { useDirection } from '../../direction-context/DirectionContext.svelte.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		refs = EMPTY_ARRAY,
		props = EMPTY_ARRAY,
		state = EMPTY_OBJECT as State,
		stateAttributesMapping,
		highlightedIndex: highlightedIndexProp,
		onHighlightedIndexChange: onHighlightedIndexChangeProp,
		orientation,
		grid,
		loopFocus,
		onLoop,
		enableHomeAndEndKeys,
		onMapChange: onMapChangeProp,
		stopEventPropagation = true,
		rootRef,
		disabledIndices,
		modifierKeys,
		highlightItemOnHover = false,
		tag = 'div',
		children,
		...elementProps
	}: CompositeRootProps<Metadata, State> = $props();

	const direction = useDirection();

	const root = useCompositeRoot(() => ({
		grid,
		loopFocus,
		onLoop,
		orientation,
		highlightedIndex: highlightedIndexProp,
		onHighlightedIndexChange: onHighlightedIndexChangeProp,
		rootRef,
		stopEventPropagation,
		enableHomeAndEndKeys,
		direction: direction(),
		disabledIndices,
		modifierKeys,
	}));

	setCompositeRootContext({
		get highlightedIndex() {
			return root.highlightedIndex;
		},
		onHighlightedIndexChange: root.onHighlightedIndexChange,
		get highlightItemOnHover() {
			return highlightItemOnHover;
		},
		relayKeyboardEvent: root.relayKeyboardEvent,
	});

	function onMapChange(newMap: Map<Element, CompositeMetadata<Metadata>>) {
		onMapChangeProp?.(newMap);
		root.onMapChange(newMap);
	}
</script>

<CompositeList elementsRef={root.elementsRef} {onMapChange}>
	<RenderElement
		{tag}
		{render}
		class={className}
		{style}
		{state}
		bind:ref
		refs={[root.ref, ...refs]}
		{stateAttributesMapping}
		props={mergePropsN([root.props, ...props, elementProps])}
		{children}
	/>
</CompositeList>
