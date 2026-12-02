<!-- Ported from mui/base-ui packages/react/src/dialog/title/DialogTitle.tsx @ v1.9.0 -->
<script lang="ts">
	import { getContext } from 'svelte';
	import { DIALOG_CONTEXT } from '../internal/context-keys.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogContext, DialogTitleProps } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		id: idProp,
		children,
		...elementProps
	}: DialogTitleProps = $props();

	const ctx = getContext<DialogContext>(DIALOG_CONTEXT);
	const id = $derived(idProp ?? ctx.titleId);
</script>

<RenderElement
	tag="h2"
	{render}
	class={className}
	{style}
	bind:ref
	props={mergeProps({ id }, elementProps)}
	{children}
/>
