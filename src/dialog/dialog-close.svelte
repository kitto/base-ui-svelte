<!-- Ported from mui/base-ui packages/react/src/dialog/close/DialogClose.tsx @ v1.9.0 -->
<script lang="ts">
	import { useDialogRootContext } from '../base/react/dialog/root/DialogRootContext.svelte.js';
	import { useButton } from '../base/react/internals/use-button/useButton.svelte.js';
	import { createChangeEventDetails } from '../base/react/internals/createBaseUIEventDetails.js';
	import { REASONS } from '../base/react/internals/reasons.js';
	import { mergeProps } from '../internal/merge-props.js';
	import RenderElement from '../internal/render-element.svelte';
	import type { DialogCloseProps, DialogCloseState } from './types.js';

	let {
		render,
		class: className,
		style,
		ref = $bindable(null),
		disabled = false,
		nativeButton = true,
		children,
		...elementProps
	}: DialogCloseProps = $props();

	const store = useDialogRootContext();
	const open = $derived(store.useState('open'));

	const { getButtonProps, buttonRef } = useButton(() => ({
		disabled,
		native: nativeButton,
	}));

	const state: DialogCloseState = $derived({ disabled });

	function handleClick(event: MouseEvent) {
		if (open) {
			store.setOpen(false, createChangeEventDetails(REASONS.closePress, event));
		}
	}
</script>

<RenderElement
	tag="button"
	{render}
	class={className}
	{style}
	{state}
	bind:ref
	refs={[buttonRef]}
	props={mergeProps({ onclick: handleClick }, elementProps, getButtonProps)}
	{children}
/>
