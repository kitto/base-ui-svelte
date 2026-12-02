<!-- Ported from mui/base-ui packages/react/src/internals/composite/item/CompositeItem.tsx @ v1.9.0 -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type {
		ClassProp,
		RenderProp,
		StyleProp,
		StateAttributesMapping,
	} from '../../../../../internal/render.js';
	import type { RefLike } from '../../../../../internal/refs.js';

	export interface CompositeItemState {}

	export interface CompositeItemProps<Metadata, State extends Record<string, any>> {
		render?: RenderProp<State> | undefined;
		class?: ClassProp<State>;
		style?: StyleProp<State>;
		ref?: HTMLElement | null | undefined;
		children?: Snippet | undefined;
		metadata?: Metadata | undefined;
		refs?: ReadonlyArray<RefLike | null | undefined> | undefined;
		props?:
			| Array<Record<string, any> | ((props: Record<string, any>) => Record<string, any>)>
			| undefined;
		state?: State | undefined;
		stateAttributesMapping?: StateAttributesMapping<State> | undefined;
		tag?: string | undefined;
		[key: string]: unknown;
	}
</script>

<script lang="ts" generics="Metadata, State extends Record<string, any>">
	import { EMPTY_ARRAY, EMPTY_OBJECT } from '../../../../utils/empty.js';
	import { mergePropsN } from '../../../../../internal/merge-props.js';
	import RenderElement from '../../../../../internal/render-element.svelte';
	import { useCompositeItem } from './useCompositeItem.svelte.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		state = EMPTY_OBJECT as State,
		props = EMPTY_ARRAY,
		refs = EMPTY_ARRAY,
		metadata,
		stateAttributesMapping,
		tag = 'div',
		children,
		...elementProps
	}: CompositeItemProps<Metadata, State> = $props();

	const item = useCompositeItem(() => ({ metadata }));
</script>

<!-- The composite ref attaches first so an outer item wins when nested items share a DOM node. -->
<RenderElement
	{tag}
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[item.compositeRef, ...refs]}
	{stateAttributesMapping}
	props={mergePropsN([item.compositeProps, ...props, elementProps])}
	{children}
/>
