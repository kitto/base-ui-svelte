<!-- Ported from mui/base-ui packages/react/src/toast/description/ToastDescription.tsx @ v1.9.0 -->
<script lang="ts">
	import { useToastLabelPart } from '../base/react/toast/utils/useToastLabelPart.svelte.js';
	import ToastNodeContent from '../base/react/toast/utils/ToastNodeContent.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastDescriptionProps, ToastDescriptionState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children: childrenProp,
		...elementProps
	}: ToastDescriptionProps = $props();

	const uid = $props.id();

	const label = useToastLabelPart(
		() => ({ idProp: idProp ?? undefined, children: childrenProp, render }),
		'description',
		uid,
	);

	const partState: ToastDescriptionState = $derived({ type: label.type });
</script>

{#snippet content()}<ToastNodeContent node={label.children} />{/snippet}

{#if label.shouldRender}
	<RenderElement
		tag="p"
		{render}
		class={className}
		{style}
		state={partState}
		bind:ref
		props={mergeProps(elementProps, { id: label.id })}
		children={content}
	/>
{/if}
