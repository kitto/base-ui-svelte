<!--
	Ported from mui/base-ui packages/react/src/use-render/useRender.ts @ v1.9.0
	Renders an element the way Base UI's parts do: `render` replaces the default tag, `state` becomes
	data-* attributes and the snippet's second argument, `props` are spread last. The public
	counterpart of `useRender`; see DIVERGENCES.md, "useRender".
-->
<script lang="ts" generics="State extends object = Record<string, unknown>">
	import InternalRenderElement from '../internal/render-element.svelte';
	import type { RenderElementProps } from './types.js';

	let {
		render,
		ref = $bindable(null),
		refs,
		state,
		stateAttributesMapping,
		props = {},
		enabled = true,
		defaultTagName = 'div',
		children,
	}: RenderElementProps<State> = $props();

	const refList = $derived(refs == null ? undefined : Array.isArray(refs) ? refs : [refs]);
</script>

<InternalRenderElement
	tag={defaultTagName}
	{render}
	{props}
	state={state ?? ({} as State)}
	{stateAttributesMapping}
	refs={refList}
	{enabled}
	{children}
	bind:ref
/>
