<!--
	Svelte port of FloatingPortalLite in packages/react/src/utils/FloatingPortalLite.tsx @ v1.9.0,
	with the useFloatingPortalNode half of FloatingPortal.component.svelte.

	`FloatingPortal` includes tabbable logic handling for focus management.
	For components that don't need tabbable logic, use `FloatingPortalLite`.
	The portal node is mounted into the container with `mount()` and the caller's context, so
	children still read their parents' context.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { BaseUIComponentProps } from '../../../internal/render.js';

	export interface FloatingPortalLiteState {}

	export interface FloatingPortalLiteProps<
		TState = FloatingPortalLiteState,
	> extends BaseUIComponentProps<TState> {
		container?:
			| HTMLElement
			| ShadowRoot
			| null
			| { current: HTMLElement | ShadowRoot | null }
			| undefined;
		children?: Snippet | undefined;
	}
</script>

<script lang="ts">
	import { getAllContexts, mount, unmount, untrack } from 'svelte';
	import { isNode } from '@floating-ui/utils/dom';
	import { createAttribute } from '../floating-ui-react/utils/createAttribute.js';
	import { usePortalContext } from '../floating-ui-react/components/FloatingPortal.svelte.js';
	import RenderElement from '../../../internal/render-element.svelte';
	import PortalMount from '../../../internal/portal-mount.svelte';

	let {
		render,
		class: className,
		style,
		children,
		container: containerProp,
		ref = $bindable(null),
		...elementProps
	}: FloatingPortalLiteProps & { ref?: HTMLElement | null } = $props();

	const attr = createAttribute('portal');

	const uniqueId = $props.id();
	const portalContext = usePortalContext();

	let containerElement = $state.raw<HTMLElement | ShadowRoot | null>(null);
	let portalNode = $state.raw<HTMLElement | null>(null);
	let containerRef: HTMLElement | ShadowRoot | null = null;

	function setPortalNodeRef(node: HTMLElement | null) {
		if (node !== null) {
			// The effect below sets `portalNode` to null when the container becomes null or changes.
			portalNode = node;
		}
	}

	$effect(() => {
		const parentPortalNode = portalContext?.portalNode;
		// Wait for the container to be resolved if explicitly `null`.
		if (containerProp === null) {
			if (containerRef) {
				containerRef = null;
				portalNode = null;
				containerElement = null;
			}
			return;
		}

		const resolvedContainer =
			(containerProp && (isNode(containerProp) ? containerProp : containerProp.current)) ??
			parentPortalNode ??
			document.body;

		if (resolvedContainer == null) {
			if (containerRef) {
				containerRef = null;
				portalNode = null;
				containerElement = null;
			}
			return;
		}

		if (containerRef !== resolvedContainer) {
			containerRef = resolvedContainer;
			portalNode = null;
			containerElement = resolvedContainer;
		}
	});

	const contexts = getAllContexts();

	// Mounts the portal node into the container. Children render inside it.
	$effect(() => {
		const target = containerElement;
		if (!target) {
			return undefined;
		}
		// Untracked: the subtree's own reads must not re-run (and remount) this effect.
		const instance = untrack(() =>
			mount(PortalMount, {
				target: target as Element,
				props: { content: portalElement },
				context: contexts,
			}),
		);
		return () => {
			void unmount(instance);
		};
	});
</script>

{#snippet portalElement()}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		bind:ref
		refs={[setPortalNodeRef]}
		props={{ id: uniqueId, [attr]: '', ...elementProps }}
	>
		{#if portalNode}
			{@render children?.()}
		{/if}
	</RenderElement>
{/snippet}
