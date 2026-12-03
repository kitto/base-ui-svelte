<!-- Ported from mui/base-ui packages/react/src/toast/action/ToastAction.tsx @ v1.9.0 -->
<script lang="ts">
	import { useToastRootContext } from '../base/react/toast/root/ToastRootContext.svelte.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { hasRenderableChildren } from '../base/react/toast/utils/isRenderableNode.js';
	import ToastNodeContent from '../base/react/toast/utils/ToastNodeContent.svelte';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { ToastActionProps, ToastActionState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled,
		nativeButton = true,
		children: childrenProp,
		...elementProps
	}: ToastActionProps = $props();

	const root = useToastRootContext();

	const actionProps = $derived.by(() => {
		const { children: _children, ...rest } = root.toast.actionProps ?? {};
		return rest;
	});
	const computedChildren = $derived(root.toast.actionProps?.children ?? childrenProp);

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const partState: ToastActionState = $derived({
		type: root.toast.type,
	});

	const shouldRender = $derived(hasRenderableChildren({ render, children: computedChildren }));
</script>

{#snippet content()}<ToastNodeContent node={computedChildren} />{/snippet}

{#if shouldRender}
	<RenderElement
		tag="button"
		{render}
		class={className}
		{style}
		state={partState}
		bind:ref
		refs={[buttonRef]}
		props={mergeProps(elementProps, actionProps, getButtonProps)}
		children={content}
	/>
{/if}
