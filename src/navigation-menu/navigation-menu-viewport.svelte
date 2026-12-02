<!-- Ported from mui/base-ui packages/react/src/navigation-menu/viewport/NavigationMenuViewport.tsx @ v1.9.0 -->
<script lang="ts">
	import { useIsoLayoutEffect } from '../base/utils/useIsoLayoutEffect.svelte.js';
	import { useId } from '../base/utils/useId.js';
	import { inertValue } from '../base/utils/inertValue.js';
	import { contains } from '../base/react/floating-ui-react/utils.js';
	import { getEmptyRootContext } from '../base/react/floating-ui-react/utils/getEmptyRootContext.js';
	import { useNavigationMenuRootContext } from '../base/react/navigation-menu/root/NavigationMenuRootContext.svelte.js';
	import { useNavigationMenuPositionerContext } from '../base/react/navigation-menu/positioner/NavigationMenuPositionerContext.svelte.js';
	import Guards from '../base/react/navigation-menu/viewport/NavigationMenuViewportGuards.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { NavigationMenuViewportProps } from './types.js';

	const EMPTY_ROOT_CONTEXT = getEmptyRootContext();

	let {
		render,
		class: className,
		style,
		id: idProp,
		ref = $bindable(null),
		children,
		...elementProps
	}: NavigationMenuViewportProps = $props();

	const uid = $props.id();
	const id = $derived(useId(idProp ?? undefined, undefined, uid));

	const root = useNavigationMenuRootContext();

	const positioning = useNavigationMenuPositionerContext(true);
	const hasPositioner = Boolean(positioning);
	const domReference = $derived(
		(root.floatingRootContext || EMPTY_ROOT_CONTEXT).useState('domReferenceElement'),
	);

	useIsoLayoutEffect(
		() => {
			if (domReference) {
				root.prevTriggerElementRef.current = domReference;
			}
		},
		() => [domReference, root.prevTriggerElementRef],
	);

	const viewportProps = $derived(
		mergeProps(
			{
				id,
				onfocusout(event: FocusEvent) {
					const relatedTarget = event.relatedTarget as Element | null;
					const currentTarget = event.currentTarget as Element;

					// If focus is leaving the viewport and not going to the trigger, make it inert
					// to prevent a focus loop.
					if (
						relatedTarget &&
						!contains(currentTarget, relatedTarget) &&
						relatedTarget !== domReference
					) {
						root.setViewportInert(true);
					}
				},
				...(!hasPositioner && root.viewportInert && { inert: inertValue(true) }),
			},
			elementProps,
		),
	);
</script>

{#snippet targetChildren()}
	<Guards>
		<div
			{@attach (node) => {
				root.setViewportTargetElement(node);
				return () => root.setViewportTargetElement(null);
			}}
		>
			{@render children?.()}
		</div>
	</Guards>
{/snippet}

{#snippet element()}
	<RenderElement
		tag="div"
		{render}
		class={className}
		{style}
		bind:ref
		refs={[root.setViewportElement]}
		props={viewportProps}
		children={hasPositioner ? children : targetChildren}
	/>
{/snippet}

{#if hasPositioner}
	<Guards>
		{@render element()}
	</Guards>
{:else}
	{@render element()}
{/if}
