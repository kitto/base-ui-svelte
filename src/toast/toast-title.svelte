<!-- Ported from mui/base-ui packages/react/src/toast/title/ToastTitle.tsx @ v1.9.0 -->
<script lang="ts">
	import { useToastLabelPart } from '../base/react/toast/utils/useToastLabelPart.svelte.js';
	import ToastNodeContent from '../base/react/toast/utils/ToastNodeContent.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastTitleProps, ToastTitleState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children: childrenProp,
		...elementProps
	}: ToastTitleProps = $props();

	const uid = $props.id();

	const label = useToastLabelPart(
		() => ({ idProp: idProp ?? undefined, children: childrenProp, render }),
		'title',
		uid,
	);

	const partState: ToastTitleState = $derived({ type: label.type });
</script>

{#snippet content()}<ToastNodeContent node={label.children} />{/snippet}

{#if label.shouldRender}
	<RenderElement
		tag="h2"
		{render}
		class={className}
		{style}
		state={partState}
		bind:ref
		props={mergeProps(elementProps, { id: label.id })}
		children={content}
	/>
{/if}
