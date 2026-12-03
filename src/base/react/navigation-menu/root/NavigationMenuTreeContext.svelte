<!--
	Svelte port of `TreeContext` in packages/react/src/navigation-menu/root/NavigationMenuRoot.tsx @ v1.9.0.
	Registers the root's floating node and renders the root element.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import FloatingNode from '../../floating-ui-react/components/FloatingNode.svelte';
	import { useFloatingNodeId } from '../../floating-ui-react/components/FloatingTree.svelte.js';
	import RenderElement from '../../../../internal/render-element.svelte';
	import {
		setNavigationMenuTreeContext,
		useNavigationMenuRootContext,
	} from './NavigationMenuRootContext.svelte.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		children,
		elementProps,
	}: {
		render?: any;
		class?: any;
		style?: any;
		ref?: HTMLElement | null;
		children?: Snippet | undefined;
		elementProps: Record<string, unknown>;
	} = $props();

	const uid = $props.id();
	const nodeId = useFloatingNodeId(undefined, `${uid}-node`);
	const context = useNavigationMenuRootContext();

	const rootState = $derived({
		open: context.open,
		nested: context.nested,
	});

	function setRootRef(element: HTMLElement | null) {
		context.rootRef.current = element;
	}

	setNavigationMenuTreeContext(() => nodeId);
</script>

<FloatingNode id={nodeId}>
	<RenderElement
		tag={context.nested ? 'div' : 'nav'}
		{render}
		class={className}
		{style}
		state={rootState}
		bind:ref
		refs={[setRootRef]}
		props={elementProps}
		{children}
	/>
</FloatingNode>
